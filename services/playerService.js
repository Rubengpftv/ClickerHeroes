const normalizeName = require("../utils/normalizeName");
const { randomUUID } = require("node:crypto");

//Comprobar si un jugador esta conectado.
function isPlayerConnected(connectedPlayers, name) {
  return connectedPlayers.some(
    (player) => normalizeName(player.name) === normalizeName(name),
  );
}

//buscar un jugador registrado
function findPlayerByName(players, name) {
  return players.find(
    (player) => normalizeName(player.name) === normalizeName(name),
  );
}

//Busca jugador por nombre y edita, sino existe, lo crea, si no tiene score, le crea el campo a 0
function getOrCreatePlayer(players, name, avatar) {
  let player = findPlayerByName(players, name);
  let changed = false;

  if (!player) {
    player = {
      id: randomUUID(),
      name,
      level: 1,
      color: "#3498db",
      score: 0,
      level: 1,
      damage: 1,
    };

    players.push(player);
    changed = true;
  }

  // Actualizar avatar si ha cambiado o todavía no existe.
  if (player.avatar !== avatar) {
    player.avatar = avatar;
    changed = true;
  }

  if (player.score === undefined) {
    player.score = 0;
    changed = true;
  }

  if (player.level === undefined) {
    player.level = 1;
    changed = true;
  }

  if (player.damage === undefined) {
    player.damage = 1;
    changed = true;
  }

  return { player, changed };
}

// Busca un jugador por su ID y aumenta su puntuación en un punto.
function incrementPlayerScore(players, playerId) {
  const player = players.find((player) => player.id === playerId);

  if (!player) return null;

  player.score++;

  return player;
}

module.exports = {
  isPlayerConnected,
  findPlayerByName,
  getOrCreatePlayer,
  incrementPlayerScore,
};
