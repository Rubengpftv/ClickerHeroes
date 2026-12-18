/**
 * UI EVENTS
 * Gestiona las interacciones generales de la interfaz.
 */

function setupUIEvents() {
  const playersToggle = document.getElementById("players-toggle");
  const playersPanel = document.getElementById("players-panel");

  // Mostrar u ocultar el panel de jugadores.
  playersToggle.addEventListener("click", () => {
    const isHidden = playersPanel.hidden;

    playersPanel.hidden = !isHidden;

    playersToggle.setAttribute("aria-expanded", String(isHidden));

    playersToggle.textContent = isHidden
      ? "☰ Jugadores"
      : "☰ Mostrar jugadores";
  });
}

export default setupUIEvents;
