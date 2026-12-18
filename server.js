import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { scheduleTreasure, clearTreasure } from "./services/treasureService.js";

import { loadDatabase, saveDatabase } from "./services/databaseService.js";

import registerPlayerEvents from "./sockets/playerEvents.js";
const __dirname = dirname(fileURLToPath(import.meta.url));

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

  // Estado del ataque del jefe.
  bossAttackTimer: null,
  bossAttackResolveTimer: null,
  dangerousSlots: new Set(),

  //estado de los votos
  resetVotes: new Set(),
  //esta el juego completado?
  isGameCompleted: false,

  // Estado del cofre del tesoro.
  treasureTimer: null,
  treasureActive: false,
};

// Guardado automático cada 30 segundos.
const saveInterval = setInterval(() => {
  saveDatabase(db);
  console.log("Base de datos guardada automáticamente.");
}, 30_000);

let isShuttingDown = false;
//Guardado automatico al cierre del servidor con Ctrl + c
function shutdown(signal) {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log(`\n${signal}: guardando datos antes de apagar...`);

  clearInterval(saveInterval);

  saveDatabase(db);

  console.log("Datos guardados correctamente.");

  io.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
//Evento de conexion

io.on("connection", (socket) => {
  registerPlayerEvents(io, socket, state);
});

//Ruta para los archivos estaticos con middleware adjunto.
app.use("/shared", express.static(join(__dirname, "shared")));
app.use(express.static(join(__dirname, "public")));

//poner el server a escuchar en el puerto 3000 y mensaje de bienvenida
server.listen(3000, () => {
  console.log("Servidor escuchando en http://localhost:3000");
});
