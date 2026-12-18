/* =========================================================
   IMPORTS
   Importación de servicios y módulos de eventos.
   ========================================================= */

// Servicios relacionados con los jugadores.
import {
  isPlayerConnected,
  getOrCreatePlayer,
} from "../services/playerService.js";

// Servicios generales de la partida.
import { saveDatabase } from "../services/databaseService.js";
import {
  scheduleTreasure,
  clearTreasure,
} from "../services/treasureService.js";
import {
  prepareBoss,
  checkResetVotes,
  newBoss,
} from "../services/gameService.js";
import { scheduleBossAttack } from "../services/bossAttackService.js";

// Módulos encargados de gestionar los eventos Socket.IO.
import broadcastPlayers from "./playerBroadcaster.js";
import registerTreasureEvents from "./treasureEvents.js";
import registerMovementEvents from "./movementEvents.js";
import registerResetEvents from "./resetEvents.js";
import registerCombatEvents from "./combatEvents.js";

/* =========================================================
   PLAYER EVENTS
   Registro y gestión de la conexión de los jugadores.
   ========================================================= */

function registerPlayerEvents(io, socket, state) {
  // Obtener las referencias necesarias del estado del servidor.
  const { db, connectedPlayers } = state;

  /* =======================================================
     EVENT INITIALIZATION
     Registrar los módulos de eventos del jugador.
     ======================================================= */

  // Eventos relacionados con el combate y el daño a los bosses.
  registerCombatEvents(io, socket, state, newBoss);

  // Eventos relacionados con el movimiento entre casillas.
  registerMovementEvents(io, socket, state);

  // Eventos relacionados con la aparición y recogida de cofres.
  registerTreasureEvents(io, socket, state);

  // Eventos relacionados con la votación para reiniciar la partida.
  registerResetEvents(io, socket, state, checkResetVotes);

  /* =======================================================
     PLAYER REGISTRATION
     Gestionar el registro de nuevos jugadores.
     ======================================================= */

  socket.on("registerPlayer", (playerData) => {
    // Obtener y validar los datos recibidos del cliente.
    const name =
      typeof playerData?.name === "string" ? playerData.name.trim() : "";

    const avatar = playerData?.avatar;
    const validAvatars = ["warrior", "mage", "archer", "druid"];

    // Evitar que un mismo socket registre más de un jugador.
    if (socket.data.playerId) return;

    // Comprobar que el avatar seleccionado pertenece a los disponibles.
    if (!validAvatars.includes(avatar)) {
      socket.emit(
        "registrationError",
        "El personaje seleccionado no es válido.",
      );
      return;
    }

    // Comprobar que el nombre no esté vacío.
    if (!name) {
      return socket.emit("registrationError", "El nombre no puede estar vacío");
    }

    // Evitar que dos jugadores conectados utilicen el mismo nombre.
    const alreadyConnected = isPlayerConnected(connectedPlayers, name);

    if (alreadyConnected) {
      return socket.emit("registrationError", "Este jugador ya está conectado");
    }

    /* -----------------------------------------------------
       PLAYER CREATION
       Recuperar o crear los datos persistentes del jugador.
       ----------------------------------------------------- */

    const { player } = getOrCreatePlayer(db.players, name, avatar);

    // Asociar el identificador del jugador al socket actual.
    socket.data.playerId = player.id;

    console.log("PLAYER ID ASIGNADO:", socket.data.playerId);

    /* -----------------------------------------------------
       SLOT ASSIGNMENT
       Asignar una casilla libre al jugador.
       ----------------------------------------------------- */

    const nextPlayerCount = connectedPlayers.length + 1;

    // Determinar el número de casillas disponibles según
    // la cantidad de jugadores que habrá tras el registro.
    const slotCount = nextPlayerCount <= 1 ? 3 : nextPlayerCount <= 3 ? 6 : 15;

    // Obtener las casillas que ya están ocupadas.
    const occupiedSlots = new Set(
      connectedPlayers.map((player) => player.slot),
    );

    // Buscar la primera casilla que todavía esté libre.
    const slot = Array.from({ length: slotCount }, (_, index) => index).find(
      (index) => !occupiedSlots.has(index),
    );

    // Añadir el jugador a la lista de conexiones activas.
    connectedPlayers.push({
      id: player.id,
      name: player.name,
      socketId: socket.id,
      avatar: player.avatar,
      slot,
    });

    /* -----------------------------------------------------
       GAME INITIALIZATION
       Actualizar los sistemas de la partida tras el registro.
       ----------------------------------------------------- */

    // Inicializar la vida del boss si todavía no se había preparado.
    if (state.currentBoss.hp <= 0) {
      prepareBoss(state.currentBoss, connectedPlayers.length);
      saveDatabase(db);
    }

    // Actualizar la información de los jugadores conectados.
    broadcastPlayers(io, db.players, connectedPlayers);

    // Programar los ataques del boss.
    scheduleBossAttack(io, state);

    // Confirmar al cliente que el registro ha terminado correctamente.
    socket.emit("registrationSuccess");

    /* -----------------------------------------------------
       TREASURE INITIALIZATION
       Sincronizar el estado del cofre con el nuevo jugador.
       ----------------------------------------------------- */

    // Informar al jugador si ya existe un cofre activo.
    if (state.treasureActive) {
      socket.emit("treasureSpawned");
    }

    // Programar una aparición si todavía no existe ninguna pendiente.
    scheduleTreasure(io, state);

    /* -----------------------------------------------------
       REGISTRATION LOGS
       Mostrar información del registro en el servidor.
       ----------------------------------------------------- */

    console.log("Jugador registrado:", player.name, socket.id);
    console.log("Conectados:", connectedPlayers.length);
  });

  /* =======================================================
     INITIAL BOSS SYNCHRONIZATION
     Enviar el estado actual del boss al conectarse el socket.
     ======================================================= */

  socket.emit("bossUpdate", state.currentBoss);

  /* =======================================================
     PLAYER DISCONNECTION
     Gestionar la desconexión y actualizar el estado del juego.
     ======================================================= */

  socket.on("disconnect", () => {
    const playerId = socket.data.playerId;

    /* -----------------------------------------------------
       CONNECTION REMOVAL
       Eliminar al jugador de la lista de conexiones activas.
       ----------------------------------------------------- */

    // Buscar la conexión correspondiente al socket desconectado.
    const index = connectedPlayers.findIndex(
      (player) => player.socketId === socket.id,
    );

    // Eliminar al jugador si estaba registrado.
    if (index !== -1) {
      connectedPlayers.splice(index, 1);
    }

    /* -----------------------------------------------------
       GAME STATE UPDATE
       Actualizar los sistemas afectados por la desconexión.
       ----------------------------------------------------- */

    // Si no quedan jugadores conectados, detener el sistema de cofres.
    if (connectedPlayers.length === 0) {
      clearTreasure(state);
    }

    // Eliminar el voto del jugador desconectado, si existía.
    state.resetVotes.delete(playerId);

    // Comprobar si los jugadores restantes ya han votado para reiniciar.
    checkResetVotes(io, state);

    /* -----------------------------------------------------
       DISCONNECTION LOGS
       Registrar la desconexión y actualizar el ranking.
       ----------------------------------------------------- */

    console.log("Jugador desconectado:", playerId, socket.id);

    broadcastPlayers(io, db.players, connectedPlayers);
  });
}

/* =========================================================
   EXPORT
   Exportar el registro de eventos del jugador.
   ========================================================= */

export default registerPlayerEvents;
