const fs = require("node:fs");
const {
  isPlayerConnected,
  getOrCreatePlayer,
  incrementPlayerScore,
} = require("../services/playerService");

const broadcastPlayers = require("./playerBroadcaster");
const { damageBoss } = require("../services/bossService");

function registerPlayerEvents(io, socket, state) {
  const { db, dbPath, connectedPlayers, currentBoss } = state;

  console.log("Jugador conectado:", socket.id);

  //Evento nombre
  socket.on("registerPlayer", (playerName) => {
    console.log("REGISTRO RECIBIDO:", playerName, socket.id);
    const name = playerName?.trim();
    //Si el campo esta vacio salta error
    if (!name) {
      return socket.emit("registrationError", "El nombre no puede estar vacío");
    }
    // Evitar registrar dos veces el mismo socket
    if (socket.data.playerId) return;
    //Si aya existe como player conectado salta error
    const alreadyConnected = isPlayerConnected(connectedPlayers, name);

    if (alreadyConnected) {
      return socket.emit("registrationError", "Este jugador ya está conectado");
    }
    const { player, changed } = getOrCreatePlayer(db.players, name);

    if (changed) {
      fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
    }

    socket.data.playerId = player.id;
    console.log("PLAYER ID ASIGNADO:", socket.data.playerId);
    connectedPlayers.push({
      id: player.id,
      name: player.name,
      socketId: socket.id,
    });
    broadcastPlayers(io, db.players, connectedPlayers);
    socket.emit("registrationSuccess");
    console.log("Jugador registrado:", player.name, socket.id);
    console.log("Conectados:", connectedPlayers.length);
  });

  //evento de click
  socket.on("playerClick", () => {
    const player = incrementPlayerScore(db.players, socket.data.playerId);

    if (!player) {
      console.log("Click rechazado:", socket.id);
      return;
    }

    damageBoss(currentBoss);

    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));

    console.log(`${player.name}: ${player.score} puntos`);

    broadcastPlayers(io, db.players, connectedPlayers);
    io.emit("bossUpdate", currentBoss);
  });

  socket.emit("bossUpdate", currentBoss);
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
