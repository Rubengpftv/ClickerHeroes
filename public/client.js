import renderBoss from "./js/renderBoss.js";
import setupPlayerRegister from "./js/playerRegister.js";
import renderPlayers from "./js/renderPlayers.js";

const socket = io();
let isRegistered = false;

setupPlayerRegister(socket, () => {
  isRegistered = true;
});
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

console.log("Cliente conectado a Socket.IO");

const bossContainer = document.getElementById("boss-container");

bossContainer.addEventListener("click", () => {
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

socket.on("bossDefeated", (boss) => {
  console.log(`¡${boss.name} ha sido derrotado!`);
});

socket.on("newBoss", (boss) => {
  console.log(`¡Ha aparecido un nuevo jefe: ${boss.name}!`);
  renderBoss(boss);
});

socket.on("playersUpdate", (players) => {
  console.log("Jugadores recibidos:", players);

  renderPlayers(players, socket);
  renderTopPlayers(players);
});

socket.on("connect", () => {
  console.log("Socket conectado:", socket.id);
});
