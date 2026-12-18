function createPlayerElement(player) {
  const item = document.createElement("li");
  item.classList.add("player-list-item");

  const avatar = document.createElement("img");
  avatar.src = `/Imagenes/${player.avatar}.gif`;
  avatar.alt = player.avatar;
  avatar.classList.add("player-list-avatar");

  const name = document.createElement("span");
  name.classList.add("player-list-name");
  name.textContent = player.name;

  const score = document.createElement("span");
  score.classList.add("player-list-score");
  score.textContent = `${player.score} pts`;

  const status = document.createElement("span");
  status.classList.add("player-status");
  status.classList.add(player.online ? "online" : "offline");
  status.title = player.online ? "Conectado" : "Desconectado";

  item.append(avatar, name, score, status);

  return item;
}

function renderPlayerList(players) {
  const playersList = document.getElementById("players-list");

  // Ordenar todos los jugadores por puntuación descendente.
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  playersList.innerHTML = "";

  sortedPlayers.forEach((player) => {
    playersList.appendChild(createPlayerElement(player));
  });
}

export default renderPlayerList;
