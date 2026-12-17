const express = require("express");
const { createServer } = require("node:http");
const { Server } = require("socket.io");
const { loadDatabase } = require("./services/databaseService");
const { join } = require("node:path");
const registerPlayerEvents = require("./sockets/playerEvents");

const app = express();
const server = createServer(app);
const io = new Server(server);
const db = loadDatabase();

let currentBoss = db.bosses[0];
let connectedPlayers = [];
const state = {
  db,
  connectedPlayers,
  currentBoss,
  bossParticipants: new Set(),
};
//Evento de conexion

io.on("connection", (socket) => {
  registerPlayerEvents(io, socket, state);
});

//Ruta para los archivos estaticos con middleware adjunto.
app.use(express.static(join(__dirname, "public")));

//poner el server a escuchar en el puerto 3000 y mensaje de bienvenida
server.listen(3000, () => {
  console.log("Servidor escuchando en http://localhost:3000");
});
