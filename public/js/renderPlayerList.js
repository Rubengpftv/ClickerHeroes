/* =========================================================
   PLAYER LIST
   Crea y representa los jugadores en el panel desplegable.
   ========================================================= */

// Crear el elemento HTML correspondiente a un jugador.
function createPlayerElement(player) {
  const item = document.createElement("li");
  item.classList.add("player-list-item");

  // Avatar del jugador.
  const avatar = document.createElement("img");
  avatar.src = `/Imagenes/${player.avatar}.gif`;
  avatar.alt = player.avatar;
  avatar.classList.add("player-list-avatar");

  // Nivel del jugador.
  const level = document.createElement("span");
  level.classList.add("player-list-level");
  level.textContent = `Nv. ${player.level}`;

  // Nombre del jugador.
  const name = document.createElement("span");
  name.classList.add("player-list-name");
  name.textContent = player.name;

  // Puntuación acumulada.
  const score = document.createElement("span");
  score.classList.add("player-list-score");
  score.textContent = `${player.score} pts`;

  // Estado de conexión.
  const status = document.createElement("span");
  status.classList.add("player-status");
  status.classList.add(player.online ? "online" : "offline");
  status.title = player.online ? "Conectado" : "Desconectado";

  // Añadir los elementos en el orden deseado.
  item.append(avatar, level, name, score, status);

  return item;
}

// Ordenar y representar todos los jugadores por puntuación.
function renderPlayerList(players) {
  const playersList = document.getElementById("players-list");

  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  playersList.innerHTML = "";

  sortedPlayers.forEach((player) => {
    playersList.appendChild(createPlayerElement(player));
  });
}

export default renderPlayerList;
