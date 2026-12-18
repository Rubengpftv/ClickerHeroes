const MIN_SPAWN_INTERVAL = 30_000;
const MAX_SPAWN_INTERVAL = 90_000;
const TREASURE_REWARD = 500;

// Programar la próxima aparición del cofre.
function scheduleTreasure(io, state) {
  if (
    state.treasureTimer ||
    state.treasureActive ||
    state.isGameCompleted ||
    state.connectedPlayers.length === 0
  ) {
    return;
  }

  const delay =
    Math.floor(Math.random() * (MAX_SPAWN_INTERVAL - MIN_SPAWN_INTERVAL + 1)) +
    MIN_SPAWN_INTERVAL;

  state.treasureTimer = setTimeout(() => {
    state.treasureTimer = null;

    if (state.isGameCompleted || state.connectedPlayers.length === 0) {
      return;
    }

    state.treasureActive = true;

    io.emit("treasureSpawned");
  }, delay);
}

// Intentar recoger el cofre.
function claimTreasure(state, playerId) {
  if (!state.treasureActive) return null;

  const player = state.db.players.find((player) => player.id === playerId);

  if (!player) return null;

  // Desactivar inmediatamente para impedir recompensas duplicadas.
  state.treasureActive = false;

  player.score = (player.score ?? 0) + TREASURE_REWARD;

  return player;
}

// Cancelar cualquier aparición pendiente.
function clearTreasure(state) {
  clearTimeout(state.treasureTimer);

  state.treasureTimer = null;
  state.treasureActive = false;
}

export { scheduleTreasure, claimTreasure, clearTreasure };
