import { incrementPlayerScore } from "../services/playerService.js";
import { damageBoss } from "../services/bossService.js";
import { saveDatabase } from "../services/databaseService.js";
import broadcastPlayers from "./playerBroadcaster.js";

/* =========================================================
   COMBAT EVENTS
   Gestiona los ataques de los jugadores contra los bosses.
   ========================================================= */

/**
 * Registra los eventos de combate para un jugador.
 *
 * @param {Server} io - Servidor Socket.IO.
 * @param {Socket} socket - Socket del jugador conectado.
 * @param {Object} state - Estado compartido de la partida.
 * @param {Function} newBoss - Función que gestiona la aparición del siguiente boss.
 */
function registerCombatEvents(io, socket, state, newBoss) {
  const { db, connectedPlayers } = state;

  /* -------------------------------------------------------
     PLAYER CLICK
     Procesa los ataques, actualiza la puntuación y aplica daño.
     ------------------------------------------------------- */

  socket.on("playerClick", () => {
    // Impedir ataques cuando la partida ha terminado.
    if (state.isGameCompleted) return;

    // Comprobar que el socket pertenece a un jugador conectado.
    const connectedPlayer = connectedPlayers.find(
      (player) => player.socketId === socket.id,
    );

    if (!connectedPlayer) return;

    // Comprobar si el jugador sigue en cooldown.
    const remainingCooldown = (connectedPlayer.cooldownUntil ?? 0) - Date.now();

    if (remainingCooldown > 0) {
      socket.emit("playerCooldown", remainingCooldown);
      return;
    }

    // Incrementar la puntuación del jugador.
    const player = incrementPlayerScore(db.players, socket.data.playerId);

    if (!player) {
      console.log("Click rechazado:", socket.id);
      return;
    }

    // Registrar la participación del jugador en este boss.
    state.bossParticipants.add(player.id);

    // Calcular el daño según el daño actual del jugador.
    const damage = player.damage ?? 1;

    const result = damageBoss(state.currentBoss, damage);

    console.log(`${player.name}: ${player.score} puntos | ${damage} daño`);

    // Actualizar la vida del boss en todos los clientes.
    io.emit("bossUpdate", state.currentBoss);

    // Comprobar si el boss ha sido derrotado.
    if (result.defeated) {
      io.emit("bossDefeated", state.currentBoss);

      // Obtener los identificadores de los jugadores conectados.
      const connectedIds = new Set(
        connectedPlayers.map((connected) => connected.id),
      );

      // Subir de nivel únicamente a los participantes que siguen conectados.
      for (const playerId of state.bossParticipants) {
        if (!connectedIds.has(playerId)) continue;

        const participant = db.players.find((player) => player.id === playerId);

        if (participant) {
          participant.level = (participant.level ?? 1) + 1;

          // Incrementar el daño del jugador un 10 %.
          participant.damage = (participant.damage ?? 1) * 1.1;
        }
      }

      // Generar el siguiente boss.
      newBoss(io, state);

      // Guardar los cambios de puntuación y progresión.
      saveDatabase(db);
    }

    // Actualizar el ranking de jugadores.
    broadcastPlayers(io, db.players, connectedPlayers);
  });
}

export default registerCombatEvents;
