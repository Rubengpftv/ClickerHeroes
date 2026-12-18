/* =========================================================
   IMPORTS
   Importación de dependencias y módulos del servidor.
   ========================================================= */

import express from "express";
import { createServer } from "node:http";
import { Server } from "socket.io";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

import { loadDatabase } from "./services/databaseService.js";
import registerPlayerEvents from "./sockets/playerEvents.js";
import setupServerLifecycle from "./utils/serverLifecycle.js";

/* =========================================================
   PATH CONFIGURATION
   Obtener la ruta absoluta del directorio del proyecto.
   ========================================================= */

const __dirname = dirname(fileURLToPath(import.meta.url));

/* =========================================================
   SERVER INITIALIZATION
   Crear e inicializar Express, HTTP y Socket.IO.
   ========================================================= */

const app = express();
const server = createServer(app);
const io = new Server(server);

/* =========================================================
   DATABASE INITIALIZATION
   Cargar los datos persistentes del juego.
   ========================================================= */

const db = loadDatabase();

/* =========================================================
   GAME STATE
   Estado compartido entre los diferentes módulos del servidor.
   ========================================================= */

let currentBoss = db.bosses[0];
let connectedPlayers = [];

const state = {
  db,
  connectedPlayers,
  currentBoss,

  // Jugadores que participan en el combate contra el boss.
  bossParticipants: new Set(),

  // Estado de los ataques automáticos del boss.
  bossAttackTimer: null,
  bossAttackResolveTimer: null,
  dangerousSlots: new Set(),

  // Estado de las votaciones para reiniciar la partida.
  resetVotes: new Set(),

  // Indica si se ha derrotado al último boss.
  isGameCompleted: false,

  // Estado del cofre del tesoro.
  treasureTimer: null,
  treasureActive: false,
};

/* =========================================================
   SERVER LIFECYCLE
   Inicializar el guardado automático y el apagado seguro.
   ========================================================= */

setupServerLifecycle(io, db);

/* =========================================================
   SOCKET CONNECTION
   Registrar los eventos cuando se conecta un cliente.
   ========================================================= */

io.on("connection", (socket) => {
  registerPlayerEvents(io, socket, state);
});

/* =========================================================
   STATIC FILES
   Servir los archivos públicos del frontend y recursos compartidos.
   ========================================================= */

// Recursos compartidos entre cliente y servidor.
app.use("/shared", express.static(join(__dirname, "shared")));

// Archivos estáticos del frontend.
app.use(express.static(join(__dirname, "public")));

/* =========================================================
   SERVER LISTEN
   Iniciar el servidor en el puerto 3000.
   ========================================================= */

const PORT = process.env.PORT || 3001;

server.listen(PORT, () => {
  console.log(`Servidor escuchando en el puerto ${PORT}`);
});
