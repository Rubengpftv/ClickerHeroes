
import { saveDatabase } from "../services/databaseService.js";

/* =========================================================
   SERVER LIFECYCLE
   Gestiona el guardado automático y el apagado del servidor.
   ========================================================= */

/**
 * Inicializa las tareas del ciclo de vida del servidor.
 *
 * @param {Server} io - Servidor Socket.IO.
 * @param {Object} db - Base de datos del juego.
 */
function setupServerLifecycle(io, db) {

  /* -------------------------------------------------------
     AUTOMATIC DATABASE SAVE
     Guarda la base de datos cada 30 segundos.
     ------------------------------------------------------- */

  const saveInterval = setInterval(() => {
    saveDatabase(db);
    console.log("Base de datos guardada automáticamente.");
  }, 30_000);


  /* -------------------------------------------------------
     SERVER SHUTDOWN
     Guarda los datos y cierra el servidor correctamente.
     ------------------------------------------------------- */

  let isShuttingDown = false;

  function shutdown(signal) {
    // Evitar ejecutar el apagado varias veces.
    if (isShuttingDown) return;

    isShuttingDown = true;

    console.log(`\n${signal}: guardando datos antes de apagar...`);

    clearInterval(saveInterval);

    saveDatabase(db);

    console.log("Datos guardados correctamente.");

    io.close(() => {
      process.exit(0);
    });
  }


  /* -------------------------------------------------------
     PROCESS SIGNALS
     Detecta las señales de apagado del sistema.
     ------------------------------------------------------- */

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

export default setupServerLifecycle;
