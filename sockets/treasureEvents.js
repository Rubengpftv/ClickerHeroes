import broadcastPlayers from "./playerBroadcaster.js";
import { saveDatabase } from "../services/databaseService.js";
import {
  claimTreasure,
  scheduleTreasure,
} from "../services/treasureService.js";
/* =========================================================
   TREASURE EVENTS
   Gestiona las solicitudes de recogida del cofre.
   ========================================================= */

/**
 * Registra los eventos del cofre para un socket.
 *
 * @param {Server} io - Servidor Socket.IO.
 * @param {Socket} socket - Socket del jugador conectado.
 * @param {Object} state - Estado compartido de la partida.
 */
function registerTreasureEvents(io, socket, state) {
  const { db, connectedPlayers } = state;

  /* -------------------------------------------------------
     CLAIM TREASURE
     Permite a un jugador recoger el cofre y obtener 500 puntos.
     ------------------------------------------------------- */

  socket.on("claimTreasure", () => {
    const playerId = socket.data.playerId;

    // Comprobar que el jugador está registrado y conectado
    // mediante el socket que realiza la petición.
    const connectedPlayer = connectedPlayers.find(
      (player) => player.id === playerId && player.socketId === socket.id,
    );

    if (!connectedPlayer) return;

    // Intentar reclamar la recompensa.
    const player = claimTreasure(state, playerId);

    // Si otro jugador ya ha recogido el cofre, no hacer nada.
    if (!player) return;

    console.log(`${player.name} ha recogido el cofre: +500 puntos`);

    // Comunicar a todos quién ha conseguido la recompensa.
    io.emit("treasureClaimed", {
      playerName: player.name,
      reward: 500,
    });

    // Actualizar el ranking de todos los clientes.
    broadcastPlayers(io, db.players, connectedPlayers);

    // Guardar la nueva puntuación.
    saveDatabase(db);

    // Programar la siguiente aparición.
    scheduleTreasure(io, state);
  });
}

export default registerTreasureEvents;
