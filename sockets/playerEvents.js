import {
  isPlayerConnected,
  getOrCreatePlayer,
} from "../services/playerService.js";

import broadcastPlayers from "./playerBroadcaster.js";
import { saveDatabase } from "../services/databaseService.js";
import getSlotCount from "../shared/slotService.js";
import {
  scheduleTreasure,
  clearTreasure,
} from "../services/treasureService.js";
import registerTreasureEvents from "./treasureEvents.js";
import registerMovementEvents from "./movementEvents.js";
import registerResetEvents from "./resetEvents.js";
import registerCombatEvents from "./combatEvents.js";

const LEVEL_DAMAGE_BONUS = 0.1;
const ATTACK_MIN_INTERVAL = 10_000;
const ATTACK_MAX_INTERVAL = 20_000;
const ATTACK_WARNING_DURATION = 2_000;
const ATTACK_COOLDOWN = 3_000;
const ATTACK_SLOT_PERCENTAGE = 0.3;

function prepareBoss(boss, playerCount) {
  const baseMaxHp = boss.baseMaxHp ?? boss.maxhp;

  boss.baseMaxHp = baseMaxHp;
  boss.maxhp = baseMaxHp * Math.max(1, playerCount);
  boss.hp = boss.maxhp;
}

function resetGame(io, state) {
  cancelBossAttack(io, state);

  // Restaurar la vida de todos los bosses.
  for (const boss of state.db.bosses) {
    prepareBoss(boss, state.connectedPlayers.length);
  }

  // Volver al primer boss.
  state.currentBoss = state.db.bosses[0];

  // Limpiar estados de la partida anterior.
  state.bossParticipants.clear();
  state.resetVotes.clear();
  state.isGameCompleted = false;

  saveDatabase(state.db);

  // Sincronizar el reinicio con todos los clientes.
  io.emit("gameReset", state.currentBoss);

  scheduleBossAttack(io, state);
}
function checkResetVotes(io, state) {
  const connectedIds = state.connectedPlayers.map((player) => player.id);

  if (connectedIds.length === 0) return;

  const allVoted = connectedIds.every((id) => state.resetVotes.has(id));

  if (allVoted) {
    resetGame(io, state);
  }
}

function newBoss(io, state) {
  cancelBossAttack(io, state);
  const nextBoss = state.db.bosses.find(
    (boss) => boss.id === state.currentBoss.id + 1,
  );

  if (!nextBoss) {
    console.log("¡Todos los jefes han sido derrotados!");

    state.isGameCompleted = true;

    io.emit("gameCompleted");

    return;
  }

  state.currentBoss = nextBoss;

  // Calcular vida según jugadores conectados en este instante.
  prepareBoss(nextBoss, state.connectedPlayers.length);

  // Limpiar participantes del jefe anterior.
  state.bossParticipants.clear();

  saveDatabase(state.db);

  io.emit("newBoss", state.currentBoss);
  scheduleBossAttack(io, state);
}

function cancelBossAttack(io, state) {
  clearTimeout(state.bossAttackTimer);
  clearTimeout(state.bossAttackResolveTimer);

  state.bossAttackTimer = null;
  state.bossAttackResolveTimer = null;

  state.dangerousSlots.clear();

  io.emit("bossAttackEnd");
}

function scheduleBossAttack(io, state) {
  // No programar otro ataque si ya hay uno pendiente.
  if (state.bossAttackTimer) return;

  if (state.currentBoss.hp <= 0 || !state.connectedPlayers.length) {
    return;
  }

  const randomInterval =
    Math.floor(
      Math.random() * (ATTACK_MAX_INTERVAL - ATTACK_MIN_INTERVAL + 1),
    ) + ATTACK_MIN_INTERVAL;

  state.bossAttackTimer = setTimeout(() => {
    state.bossAttackTimer = null;

    if (state.currentBoss.hp <= 0 || !state.connectedPlayers.length) {
      return;
    }

    launchBossAttack(io, state);
  }, randomInterval);
}

function launchBossAttack(io, state) {
  const bossAtWarning = state.currentBoss;

  // Obtener todos los slots disponibles.
  const totalSlots = getSlotCount(state.connectedPlayers.length);

  const allSlots = Array.from({ length: totalSlots }, (_, index) => index);

  // Calcular un tercio de todos los slots.
  const slotsToAttack = Math.max(1, Math.floor(totalSlots / 3));

  // Mezclar todos los slots y seleccionar los amenazados.
  const shuffledSlots = [...allSlots].sort(() => Math.random() - 0.5);

  const selectedSlots = shuffledSlots.slice(0, slotsToAttack);

  state.dangerousSlots = new Set(selectedSlots);

  console.log("El jefe amenaza las casillas:", selectedSlots);

  // Avisar a todos los clientes.
  io.emit("bossAttackWarning", selectedSlots);

  // Resolver el ataque después de 2 segundos.
  state.bossAttackResolveTimer = setTimeout(() => {
    state.bossAttackResolveTimer = null;

    // Comprobar que seguimos luchando contra el mismo jefe.
    if (state.currentBoss !== bossAtWarning) return;

    for (const player of state.connectedPlayers) {
      if (!state.dangerousSlots.has(player.slot)) continue;

      // Aplicar cooldown al jugador afectado.
      player.cooldownUntil = Date.now() + ATTACK_COOLDOWN;

      io.to(player.socketId).emit("playerCooldown", ATTACK_COOLDOWN);

      console.log(`${player.name} ha recibido el ataque del jefe.`);
    }

    state.dangerousSlots.clear();

    io.emit("bossAttackEnd");

    // Programar el siguiente ataque.
    scheduleBossAttack(io, state);
  }, ATTACK_WARNING_DURATION);
}

function registerPlayerEvents(io, socket, state) {
  const { db, connectedPlayers } = state;

  /* -------------------------------------------------------
   COMBAT EVENTS
   Inicializar los eventos de combate del jugador.
   ------------------------------------------------------- */

  registerCombatEvents(io, socket, state, newBoss);
  /* -------------------------------------------------------
   MOVEMENT EVENTS
   Inicializar los eventos de movimiento del jugador.
   ------------------------------------------------------- */

  registerMovementEvents(io, socket, state);

  // Inicializar los eventos de recogida del cofre.
  registerTreasureEvents(io, socket, state);
  console.log("Jugador conectado:", socket.id);

  /* -------------------------------------------------------
   RESET EVENTS
   Inicializar el sistema de votación para reiniciar.
   ------------------------------------------------------- */

  registerResetEvents(io, socket, state, checkResetVotes);

  //Evento nombre
  socket.on("registerPlayer", (playerData) => {
    const name =
      typeof playerData?.name === "string" ? playerData.name.trim() : "";

    const avatar = playerData?.avatar;
    const validAvatars = ["warrior", "mage", "archer", "druid"];
    // Evitar registrar dos veces el mismo socket
    if (socket.data.playerId) return;

    if (!validAvatars.includes(avatar)) {
      socket.emit(
        "registrationError",
        "El personaje seleccionado no es válido.",
      );
      return;
    }
    //Si el campo esta vacio salta error
    if (!name) {
      return socket.emit("registrationError", "El nombre no puede estar vacío");
    }
    //Si aya existe como player conectado salta error
    const alreadyConnected = isPlayerConnected(connectedPlayers, name);

    if (alreadyConnected) {
      return socket.emit("registrationError", "Este jugador ya está conectado");
    }
    const { player, changed } = getOrCreatePlayer(db.players, name, avatar);

    socket.data.playerId = player.id;
    console.log("PLAYER ID ASIGNADO:", socket.data.playerId);
    const nextPlayerCount = connectedPlayers.length + 1;

    const slotCount = nextPlayerCount <= 1 ? 3 : nextPlayerCount <= 3 ? 6 : 15;

    const occupiedSlots = new Set(
      connectedPlayers.map((player) => player.slot),
    );

    const slot = Array.from({ length: slotCount }, (_, index) => index).find(
      (index) => !occupiedSlots.has(index),
    );

    connectedPlayers.push({
      id: player.id,
      name: player.name,
      socketId: socket.id,
      avatar: player.avatar,
      slot,
    });
    // Inicializar el primer jefe cuando entra el primer jugador.
    if (state.currentBoss.hp <= 0) {
      prepareBoss(state.currentBoss, connectedPlayers.length);
      saveDatabase(db);
    }

    broadcastPlayers(io, db.players, connectedPlayers);
    scheduleBossAttack(io, state);
    socket.emit("registrationSuccess");
    // Si ya había un cofre activo, informar al nuevo jugador.
    if (state.treasureActive) {
      socket.emit("treasureSpawned");
    }

    // Programar una aparición si todavía no existe ninguna pendiente.
    scheduleTreasure(io, state);

    console.log("Jugador registrado:", player.name, socket.id);
    console.log("Conectados:", connectedPlayers.length);
  });

  socket.emit("bossUpdate", state.currentBoss);
  //Evento de desconexion
  socket.on("disconnect", () => {
    const playerId = socket.data.playerId;

    const index = connectedPlayers.findIndex(
      (player) => player.socketId === socket.id,
    );

    if (index !== -1) {
      connectedPlayers.splice(index, 1);
    }

    if (connectedPlayers.length === 0) {
      clearTreasure(state);
    }

    // Eliminar su voto si había solicitado reiniciar.
    state.resetVotes.delete(playerId);

    // Comprobar si los jugadores restantes ya han votado.
    checkResetVotes(io, state);
    console.log("Jugador desconectado:", playerId, socket.id);

    broadcastPlayers(io, db.players, connectedPlayers);
  });
}

export default registerPlayerEvents;
