import { saveDatabase } from "./databaseService.js";
import { scheduleBossAttack, cancelBossAttack } from "./bossAttackService.js";
import broadcastPlayers from "../sockets/playerBroadcaster.js";

/* =========================================================
   GAME SERVICE
   Gestiona el ciclo de vida de la partida:
   preparación de bosses, progresión y reinicios.
   ========================================================= */

/* =========================================================
   PREPARE BOSS
   Calcula la vida del boss según el número de jugadores.
   ========================================================= */

function prepareBoss(boss, playerCount) {
  const baseMaxHp = boss.baseMaxHp ?? boss.maxhp;

  boss.baseMaxHp = baseMaxHp;
  boss.maxhp = baseMaxHp * Math.max(1, playerCount);
  boss.hp = boss.maxhp;
}

/* =========================================================
   RESET GAME
   Restaura la partida desde el primer boss.
   ========================================================= */

function resetGame(io, state) {
  // Cancelar los ataques pendientes de la partida anterior.
  cancelBossAttack(io, state);

  // Restaurar la vida de todos los bosses.
  for (const boss of state.db.bosses) {
    prepareBoss(boss, state.connectedPlayers.length);
  }

  // Volver al primer boss.
  state.currentBoss = state.db.bosses[0];

  // Limpiar los estados de la partida anterior.
  state.bossParticipants.clear();
  state.resetVotes.clear();
  state.isGameCompleted = false;

  // Restablecer la progresión de todos los jugadores.
  for (const player of state.db.players) {
    player.score = 0;
    player.level = 1;
    player.damage = 1;
  }

  // Actualizar el ranking de jugadores.
  broadcastPlayers(io, state.db.players, state.connectedPlayers);

  // Persistir los cambios.
  saveDatabase(state.db);

  // Comunicar el reinicio a todos los clientes.
  io.emit("gameReset", state.currentBoss);

  // Programar los ataques de la nueva partida.
  scheduleBossAttack(io, state);
}

/* =========================================================
   CHECK RESET VOTES
   Comprueba si todos los jugadores conectados han votado.
   ========================================================= */

function checkResetVotes(io, state) {
  const connectedIds = state.connectedPlayers.map((player) => player.id);

  // No reiniciar si no hay jugadores conectados.
  if (connectedIds.length === 0) return;

  const allVoted = connectedIds.every((id) => state.resetVotes.has(id));

  if (allVoted) {
    resetGame(io, state);
  }
}

/* =========================================================
   NEW BOSS
   Gestiona la aparición del siguiente boss o la victoria.
   ========================================================= */

function newBoss(io, state) {
  // Cancelar los ataques del boss anterior.
  cancelBossAttack(io, state);

  // Buscar el siguiente boss por su identificador.
  const nextBoss = state.db.bosses.find(
    (boss) => boss.id === state.currentBoss.id + 1,
  );

  // Comprobar si se han derrotado todos los bosses.
  if (!nextBoss) {
    console.log("¡Todos los jefes han sido derrotados!");

    state.isGameCompleted = true;

    io.emit("gameCompleted");

    return;
  }

  // Establecer el nuevo boss.
  state.currentBoss = nextBoss;

  // Calcular su vida según los jugadores conectados.
  prepareBoss(nextBoss, state.connectedPlayers.length);

  // Limpiar los participantes del boss anterior.
  state.bossParticipants.clear();

  // Guardar el estado actualizado.
  saveDatabase(state.db);

  // Comunicar el nuevo boss a todos los clientes.
  io.emit("newBoss", state.currentBoss);

  // Programar sus ataques.
  scheduleBossAttack(io, state);
}

/* =========================================================
   EXPORTS
   Funciones disponibles para los demás módulos.
   ========================================================= */

export { prepareBoss, resetGame, checkResetVotes, newBoss };
