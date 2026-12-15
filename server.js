const express = require("express");
const { createServer } = require("node:http");
const { join } = require("node:path");
const { Server } = require("socket.io");
const dbPath = join(__dirname, "db.json");
const fs = require("node:fs");
const db = JSON.parse(fs.readFileSync(dbPath, "utf8"));
const normalizeName = require("./utils/normalizeName");
const {
  isPlayerConnected,
  getOrCreatePlayer,
  incrementPlayerScore,
} = require("./services/playerService");
const broadcastPlayers = require("./sockets/playerBroadcaster");
const registerPlayerEvents = require("./sockets/playerEvents");

const app = express();
const server = createServer(app);
const io = new Server(server);

let currentBoss = db.bosses[0];
let connectedPlayers = [];
const state = {
  db,
  dbPath,
  connectedPlayers,
  currentBoss,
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
