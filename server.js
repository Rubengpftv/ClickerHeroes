const express = require("express");
const { createServer } = require("node:http");
const { join } = require("node:path");
const { Server } = require("socket.io");
const dbPath = join(__dirname, "db.json");
const fs = require("node:fs");
const db = JSON.parse(fs.readFileSync(dbPath, "utf8"));
const { randomUUID } = require("node:crypto");

let currentBoss = db.bosses[0];
const app = express();
const server = createServer(app);
const io = new Server(server);
let connectedPlayers = [];
//Ruta para los archivos estaticos con middleware adjunto.
app.use(express.static(join(__dirname, "public")));

//Evento de conexion
io.on("connection", (socket) => {
  console.log("Jugador conectado:", socket.id);

  //Evento nombre
  socket.on("registerPlayer", (playerName) => {
    const name = playerName?.trim();
    //Si el campo esta vacio salta error
    if (!name) {
      return socket.emit("registrationError", "El nombre no puede estar vacío");
    }
    //Si aya existe como player conectado salta error
    const alreadyConnected = connectedPlayers.some(
      (player) => player.name.toLowerCase() === name.toLowerCase(),
    );
    if (alreadyConnected) {
      return socket.emit("registrationError", "Este jugador ya está conectado");
    }
    let player = db.players.find(
      (player) => player.name.toLowerCase() === name.toLowerCase(),
    );

    if (!player) {
      player = {
        id: randomUUID(),
        name: name,
        level: 1,
        color: "#3498db",
      };
      db.players.push(player);
      fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
    }
    connectedPlayers.push({
      id: player.id,
      name: player.name,
      socketId: socket.id,
    });
  });

  //evento de click
  socket.on("playerClick", () => {
    currentBoss.hp = Math.max(0, currentBoss.hp - 1);

    io.emit("bossUpdate", currentBoss);
  });

  socket.emit("bossUpdate", currentBoss);
  //Evento de desconexion
  socket.on("disconnect", () => {
    connectedPlayers = connectedPlayers.filter(
      (player) => player.socketId !== socket.id,
    );
    console.log("Jugador desconectado:", socket.id);
  });
});

//poner el server a escuchar en el puerto 3000 y mensaje de bienvenida
server.listen(3000, () => {
  console.log("Servidor escuchando en http://localhost:3000");
});
