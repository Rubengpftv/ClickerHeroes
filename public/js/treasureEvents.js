/**
 * TREASURE EVENTS
 * Gestiona la aparición, recogida y desaparición del cofre.
 */

/**
 * Inicializa los eventos del cofre.
 *
 * @param {Socket} socket - Conexión Socket.IO del cliente.
 * @param {Function} isRegistered - Comprueba si el jugador está registrado.
 */
function setupTreasureEvents(socket, isRegistered) {
  const treasureContainer = document.getElementById("treasure-container");

  let treasureVisible = false;

  // Mostrar el cofre cuando el servidor anuncia su aparición.
  socket.on("treasureSpawned", () => {
    treasureVisible = true;
    treasureContainer.hidden = false;
  });

  // Ocultar el cofre cuando un jugador lo recoge.
  socket.on("treasureClaimed", ({ playerName, reward }) => {
    treasureVisible = false;
    treasureContainer.hidden = true;

    console.log(`${playerName} ha conseguido ${reward} puntos.`);
  });

  // Solicitar al servidor la recogida del cofre.
  treasureContainer.addEventListener("click", () => {
    if (!isRegistered() || !treasureVisible) return;

    socket.emit("claimTreasure");
  });
}

export default setupTreasureEvents;
