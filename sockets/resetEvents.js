/* =========================================================
   IMPORTS
   ========================================================= */

/* =========================================================
   RESET EVENTS
   Gestiona las solicitudes de reinicio de los jugadores.
   ========================================================= */

/**
 * Registra los eventos de reinicio para un jugador.
 *
 * @param {Server} io - Servidor Socket.IO.
 * @param {Socket} socket - Socket del jugador conectado.
 * @param {Object} state - Estado compartido de la partida.
 * @param {Function} checkResetVotes - Comprueba si todos han votado.
 */
function registerResetEvents(io, socket, state, checkResetVotes) {
  /* -------------------------------------------------------
     REQUEST RESET
     Registra el voto de un jugador para reiniciar la partida.
     ------------------------------------------------------- */

  socket.on("requestReset", () => {
    const playerId = socket.data.playerId;

    // Solo pueden votar los jugadores registrados y conectados.
    const connectedPlayer = state.connectedPlayers.find(
      (player) => player.id === playerId && player.socketId === socket.id,
    );

    if (!connectedPlayer) return;

    // Evitar solicitudes duplicadas.
    if (state.resetVotes.has(playerId)) return;

    state.resetVotes.add(playerId);

    const totalPlayers = state.connectedPlayers.length;
    const votes = state.resetVotes.size;

    console.log(`Votos para reiniciar: ${votes}/${totalPlayers}`);

    // Informar a todos los clientes del progreso de la votación.
    io.emit("resetVoteUpdate", {
      votes,
      totalPlayers,
    });

    // Comprobar si todos los jugadores han votado.
    checkResetVotes(io, state);
  });
}

export default registerResetEvents;
