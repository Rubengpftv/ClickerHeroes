import renderBoss from "./js/renderBoss.js";

const socket = io();
const playerName = prompt("Introduce tu nombre de jugador:");
let isRegistered = false;

// Muestra los tres jugadores con mayor puntuación.
function renderTopPlayers(players) {
  const topPlayers = document.getElementById("top-players");

  topPlayers.innerHTML = "";

  players.slice(0, 3).forEach((player, index) => {
    const playerElement = document.createElement("div");

    playerElement.textContent = `${index + 1}. ${player.name} - ${player.score} pts`;

    topPlayers.appendChild(playerElement);
  });
}

socket.on("registrationSuccess", () => {
  isRegistered = true;
  console.log("Registro completado. Ya puedes jugar.");
});

socket.on("registrationError", (message) => {
  alert(message);
  console.error("Error de registro:", message);
});

console.log("Cliente conectado a Socket.IO");

document.addEventListener("click", () => {
  if (!isRegistered) return;

  socket.emit("playerClick");
});

socket.on("playerClick", (playerId) => {
  console.log("Otro jugador ha hecho click:", playerId);
});

socket.on("bossUpdate", (boss) => {
  console.log("Boss recibido:", boss);
  renderBoss(boss);
});

socket.on("playersUpdate", (players) => {
  console.log("Jugadores recibidos:", players);

  renderTopPlayers(players);
});

socket.on("connect", () => {
  console.log("Socket conectado:", socket.id);
  console.log("Registrando jugador:", playerName);

  socket.emit("registerPlayer", playerName);
});
