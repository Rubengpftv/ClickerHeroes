/**
 * COMBAT EVENTS
 * Gestiona la interacción del jugador con el boss,
 * los ataques de otros jugadores y el cooldown por aturdimiento.
 */

/**
 * Inicializa los eventos de combate.
 *
 * @param {Socket} socket - Conexión Socket.IO.
 * @param {Function} isRegistered - Comprueba si el jugador está registrado.
 */
function setupCombatEvents(socket, isRegistered) {
  const bossContainer = document.getElementById("boss-container");
  const cooldownMessage = document.getElementById("click-cooldown");

  let clickCooldownUntil = 0;

  // Enviar un ataque cuando el jugador pulsa sobre el boss.
  bossContainer.addEventListener("click", () => {
    if (!isRegistered()) return;
    if (Date.now() < clickCooldownUntil) return;

    socket.emit("playerClick");
  });

  // Informar de los ataques realizados por otros jugadores.
  socket.on("playerClick", (playerId) => {
    console.log("Otro jugador ha hecho click:", playerId);
  });

  // Aplicar el cooldown cuando el servidor aturde al jugador.
  socket.on("playerCooldown", (duration) => {
    clickCooldownUntil = Date.now() + duration;

    cooldownMessage.hidden = false;
    cooldownMessage.textContent = "¡Aturdido! No puedes atacar.";

    setTimeout(() => {
      if (Date.now() >= clickCooldownUntil) {
        cooldownMessage.hidden = true;
      }
    }, duration);
  });
}

export default setupCombatEvents;
