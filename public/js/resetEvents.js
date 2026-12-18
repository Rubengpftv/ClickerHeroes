import renderBoss from "./renderBoss.js";

/**
 * RESET EVENTS
 * Gestiona la votación para reiniciar la partida y la pantalla de victoria.
 */

/**
 * Inicializa los eventos relacionados con el reinicio.
 *
 * @param {Socket} socket - Conexión Socket.IO.
 * @param {Function} isRegistered - Comprueba si el jugador está registrado.
 */
function setupResetEvents(socket, isRegistered) {
  const resetButton = document.getElementById("reset-button");
  const victoryResetButton = document.getElementById("victory-reset-button");
  const gameCompletedScreen = document.getElementById("game-completed");

  let hasVotedReset = false;

  // Solicitar el reinicio de la partida.
  function requestReset() {
    if (!isRegistered() || hasVotedReset) return;

    hasVotedReset = true;

    resetButton.disabled = true;
    victoryResetButton.disabled = true;

    socket.emit("requestReset");
  }

  // Registrar los botones de reinicio.
  resetButton.addEventListener("click", requestReset);
  victoryResetButton.addEventListener("click", requestReset);

  // Actualizar el contador de votos.
  socket.on("resetVoteUpdate", ({ votes, totalPlayers }) => {
    const text = `Reiniciar (${votes}/${totalPlayers})`;

    resetButton.textContent = text;
    victoryResetButton.textContent = text;
  });

  // Restaurar la interfaz cuando el servidor confirma el reinicio.
  socket.on("gameReset", (boss) => {
    console.log("Partida reiniciada.");

    hasVotedReset = false;

    resetButton.disabled = false;
    victoryResetButton.disabled = false;

    resetButton.textContent = "Reiniciar";
    victoryResetButton.textContent = "Reiniciar";

    gameCompletedScreen.hidden = true;

    renderBoss(boss);
  });

  // Mostrar la pantalla de victoria.
  socket.on("gameCompleted", () => {
    gameCompletedScreen.hidden = false;
  });
}

export default setupResetEvents;
