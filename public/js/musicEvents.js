
/**
 * MUSIC EVENTS
 * Gestiona la reproducción y el silenciamiento de la música.
 */

// Inicializar los controles de música.
function setupMusicEvents(onRegistered) {
  const backgroundMusic = document.getElementById("background-music");
  const musicToggle = document.getElementById("music-toggle");

  // Configuración inicial del reproductor.
  backgroundMusic.volume = 0.25;

  let isMusicMuted = false;

  // Iniciar la música cuando el jugador entra en la partida.
  function startBackgroundMusic() {
    backgroundMusic.play().catch(console.error);
  }

  // Alternar entre música activada y silenciada.
  musicToggle.addEventListener("click", () => {
    isMusicMuted = !isMusicMuted;

    backgroundMusic.muted = isMusicMuted;

    musicToggle.textContent = isMusicMuted ? "🔇" : "🔊";

    musicToggle.setAttribute(
      "aria-label",
      isMusicMuted ? "Activar música" : "Silenciar música",
    );

    musicToggle.title = isMusicMuted ? "Activar música" : "Silenciar música";
  });

  // Devolver la función para que el registro pueda iniciar la música.
  return startBackgroundMusic;
}

export default setupMusicEvents;
