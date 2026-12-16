const {
  isPlayerConnected,
  getOrCreatePlayer,
  incrementPlayerScore,
} = require("../services/playerService");

const broadcastPlayers = require("./playerBroadcaster");
const { damageBoss } = require("../services/bossService");
const { saveDatabase } = require("../services/databaseService");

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

    const result = damageBoss(state.currentBoss);

    saveDatabase(db);

    console.log(`${player.name}: ${player.score} puntos`);

    broadcastPlayers(io, db.players, connectedPlayers);

    io.emit("bossUpdate", state.currentBoss);

    if (result.defeated) {
      io.emit("bossDefeated", state.currentBoss);

      const nextBoss = db.bosses.find(
        (boss) => boss.id === state.currentBoss.id + 1,
      );

      if (!nextBoss) {
        console.log("¡Todos los jefes han sido derrotados!");
        return;
      }

      state.currentBoss = nextBoss;

      io.emit("newBoss", state.currentBoss);

      saveDatabase(db);
    }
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
