import renderBoss from "./renderBoss.js";

/**
 * BOSS EVENTS
 * Gestiona los eventos recibidos del servidor relacionados con los bosses.
 */

/**
 * Inicializa los eventos del boss.
 *
 * @param {Socket} socket - Conexión Socket.IO.
 */
function setupBossEvents(socket) {
  // Recibir actualizaciones de vida del boss.
  socket.on("bossUpdate", (boss) => {
    console.log("Boss recibido:", boss);
    renderBoss(boss);
  });

  // Informar de la derrota de un boss.
  socket.on("bossDefeated", (boss) => {
    console.log(`¡${boss.name} ha sido derrotado!`);
  });

  // Mostrar el siguiente boss.
  socket.on("newBoss", (boss) => {
    console.log(`¡Ha aparecido un nuevo jefe: ${boss.name}!`);
    renderBoss(boss);
  });
}

export default setupBossEvents;
