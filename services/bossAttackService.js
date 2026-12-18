import getSlotCount from "../shared/slotService.js";

/* =========================================================
   BOSS ATTACK SERVICE
   Gestiona la planificación y ejecución de los ataques
   automáticos de los bosses.
   ========================================================= */

/* ---------------------------------------------------------
   ATTACK CONFIGURATION
   Parámetros que controlan el comportamiento de los ataques.
   --------------------------------------------------------- */

const ATTACK_MIN_INTERVAL = 10_000;
const ATTACK_MAX_INTERVAL = 20_000;
const ATTACK_WARNING_DURATION = 2_000;
const ATTACK_COOLDOWN = 3_000;

/* =========================================================
   CANCEL BOSS ATTACK
   Cancela los ataques pendientes y limpia las casillas
   peligrosas.
   ========================================================= */

function cancelBossAttack(io, state) {
  clearTimeout(state.bossAttackTimer);
  clearTimeout(state.bossAttackResolveTimer);

  state.bossAttackTimer = null;
  state.bossAttackResolveTimer = null;

  state.dangerousSlots.clear();

  // Informar a los clientes de que ya no hay peligro.
  io.emit("bossAttackEnd");
}

/* =========================================================
   SCHEDULE BOSS ATTACK
   Programa un ataque automático en un intervalo aleatorio.
   ========================================================= */

function scheduleBossAttack(io, state) {
  // Evitar programar varios ataques simultáneamente.
  if (state.bossAttackTimer) return;

  // No atacar si el boss está derrotado o no hay jugadores.
  if (state.currentBoss.hp <= 0 || !state.connectedPlayers.length) {
    return;
  }

  const randomInterval =
    Math.floor(
      Math.random() * (ATTACK_MAX_INTERVAL - ATTACK_MIN_INTERVAL + 1),
    ) + ATTACK_MIN_INTERVAL;

  state.bossAttackTimer = setTimeout(() => {
    state.bossAttackTimer = null;

    // Volver a comprobar las condiciones antes de atacar.
    if (state.currentBoss.hp <= 0 || !state.connectedPlayers.length) {
      return;
    }

    launchBossAttack(io, state);
  }, randomInterval);
}

/* =========================================================
   LAUNCH BOSS ATTACK
   Selecciona las casillas amenazadas y ejecuta el ataque.
   ========================================================= */

function launchBossAttack(io, state) {
  const bossAtWarning = state.currentBoss;

  /* -------------------------------------------------------
     SLOT SELECTION
     Seleccionar aleatoriamente un tercio de las casillas.
     ------------------------------------------------------- */

  const totalSlots = getSlotCount(state.connectedPlayers.length);

  const allSlots = Array.from({ length: totalSlots }, (_, index) => index);

  const slotsToAttack = Math.max(1, Math.floor(totalSlots / 3));

  const shuffledSlots = [...allSlots].sort(() => Math.random() - 0.5);

  const selectedSlots = shuffledSlots.slice(0, slotsToAttack);

  state.dangerousSlots = new Set(selectedSlots);

  console.log("El jefe amenaza las casillas:", selectedSlots);

  /* -------------------------------------------------------
     ATTACK WARNING
     Avisar a los jugadores antes de resolver el ataque.
     ------------------------------------------------------- */

  io.emit("bossAttackWarning", selectedSlots);

  /* -------------------------------------------------------
     ATTACK RESOLUTION
     Aplicar el cooldown a los jugadores afectados.
     ------------------------------------------------------- */

  state.bossAttackResolveTimer = setTimeout(() => {
    state.bossAttackResolveTimer = null;

    // Comprobar que seguimos luchando contra el mismo boss.
    if (state.currentBoss !== bossAtWarning) return;

    for (const player of state.connectedPlayers) {
      if (!state.dangerousSlots.has(player.slot)) continue;

      // Aplicar el tiempo de aturdimiento al jugador.
      player.cooldownUntil = Date.now() + ATTACK_COOLDOWN;

      // Notificar individualmente al jugador afectado.
      io.to(player.socketId).emit("playerCooldown", ATTACK_COOLDOWN);

      console.log(`${player.name} ha recibido el ataque del jefe.`);
    }

    // Limpiar las casillas amenazadas.
    state.dangerousSlots.clear();

    io.emit("bossAttackEnd");

    // Programar el siguiente ataque.
    scheduleBossAttack(io, state);
  }, ATTACK_WARNING_DURATION);
}

/* =========================================================
   EXPORTS
   Funciones disponibles para los módulos del servidor.
   ========================================================= */

export { scheduleBossAttack, cancelBossAttack };
