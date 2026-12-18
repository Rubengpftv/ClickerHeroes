import broadcastPlayers from "./playerBroadcaster.js";

/* =========================================================
   MOVEMENT EVENTS
   Gestiona el movimiento de los jugadores entre slots.
   ========================================================= */

/**
 * Registra los eventos de movimiento para un jugador.
 *
 * @param {Server} io - Servidor Socket.IO.
 * @param {Socket} socket - Socket del jugador conectado.
 * @param {Object} state - Estado compartido de la partida.
 */
function registerMovementEvents(io, socket, state) {
  const { db, connectedPlayers } = state;

  /* -------------------------------------------------------
     MOVE PLAYER
     Permite a un jugador cambiar a un slot disponible.
     ------------------------------------------------------- */

  socket.on("movePlayer", (targetSlot) => {
    // Buscar al jugador asociado al socket que solicita el movimiento.
    const player = connectedPlayers.find(
      (player) => player.id === socket.data.playerId,
    );

    if (!player) return;

    // Comprobar si el slot de destino está ocupado.
    const occupied = connectedPlayers.some(
      (connected) => connected.slot === targetSlot,
    );

    if (occupied) return;

    // Actualizar la posición del jugador.
    player.slot = targetSlot;

    // Sincronizar las posiciones con todos los clientes.
    broadcastPlayers(io, db.players, connectedPlayers);
  });
}

export default registerMovementEvents;
