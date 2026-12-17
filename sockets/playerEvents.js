const {
  isPlayerConnected,
  getOrCreatePlayer,
  incrementPlayerScore,
} = require("../services/playerService");

const broadcastPlayers = require("./playerBroadcaster");
const { damageBoss } = require("../services/bossService");
const { saveDatabase } = require("../services/databaseService");

const LEVEL_DAMAGE_BONUS = 0.1;

function prepareBoss(boss, playerCount) {
  const baseMaxHp = boss.baseMaxHp ?? boss.maxhp;

  boss.baseMaxHp = baseMaxHp;
  boss.maxhp = baseMaxHp * Math.max(1, playerCount);
  boss.hp = boss.maxhp;
}

function newBoss(io, state) {
  const nextBoss = state.db.bosses.find(
    (boss) => boss.id === state.currentBoss.id + 1,
  );

  if (!nextBoss) {
    console.log("¡Todos los jefes han sido derrotados!");
    return;
  }

  state.currentBoss = nextBoss;

  // Calcular vida según jugadores conectados en este instante.
  prepareBoss(nextBoss, state.connectedPlayers.length);

  // Limpiar participantes del jefe anterior.
  state.bossParticipants.clear();

  saveDatabase(state.db);

  io.emit("newBoss", state.currentBoss);
}

function registerPlayerEvents(io, socket, state) {
  const { db, connectedPlayers } = state;
  console.log("Jugador conectado:", socket.id);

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
    if (changed) {
      saveDatabase(db);
    }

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
    socket.emit("registrationSuccess");
    console.log("Jugador registrado:", player.name, socket.id);
    console.log("Conectados:", connectedPlayers.length);
  });

  // Evento para cambiar de slot
  socket.on("movePlayer", (targetSlot) => {
    const player = connectedPlayers.find(
      (player) => player.id === socket.data.playerId,
    );

    if (!player) return;

    // Comprobar que el slot de destino está libre
    const occupied = connectedPlayers.some(
      (connected) => connected.slot === targetSlot,
    );

    if (occupied) return;

    player.slot = targetSlot;

    broadcastPlayers(io, db.players, connectedPlayers);
  });

  //evento de click
  socket.on("playerClick", () => {
    const player = incrementPlayerScore(db.players, socket.data.playerId);

    if (!player) {
      console.log("Click rechazado:", socket.id);
      return;
    }

    // Registrar que este jugador ha participado en el combate.
    state.bossParticipants.add(player.id);

    // Daño según nivel: cada nivel aumenta un 10 % el daño.
    const damage = player.damage ?? 1;

    const result = damageBoss(state.currentBoss, damage);

    console.log(`${player.name}: ${player.score} puntos | ${damage} daño`);

    io.emit("bossUpdate", state.currentBoss);

    if (result.defeated) {
      io.emit("bossDefeated", state.currentBoss);

      // Obtener los jugadores que siguen conectados en este instante.
      const connectedIds = new Set(
        connectedPlayers.map((connected) => connected.id),
      );

      // Subir nivel solamente a los participantes que siguen conectados.
      for (const playerId of state.bossParticipants) {
        if (!connectedIds.has(playerId)) continue;

        const participant = db.players.find((player) => player.id === playerId);

        if (participant) {
          participant.level = (participant.level ?? 1) + 1;

          // Aumentar el daño un 10 %.
          participant.damage = (participant.damage ?? 1) * 1.1;
        }
      }

      // Crear el siguiente jefe y calcular su vida.
      newBoss(io, state);
    }

    saveDatabase(db);
    broadcastPlayers(io, db.players, connectedPlayers);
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
    console.log("Jugador desconectado:", playerId, socket.id);

    broadcastPlayers(io, db.players, connectedPlayers);
  });
}

module.exports = registerPlayerEvents;
