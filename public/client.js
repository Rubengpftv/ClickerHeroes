import renderBoss from "./js/renderBoss.js";
import setupPlayerRegister from "./js/playerRegister.js";
import renderPlayers from "./js/renderPlayers.js";
import renderPlayerList from "./js/renderPlayerList.js";

const socket = io();

const backgroundMusic = document.getElementById("background-music");
const musicToggle = document.getElementById("music-toggle");
let isMusicMuted = false;
musicToggle.addEventListener("click", () => {
  isMusicMuted = !isMusicMuted;

  backgroundMusic.muted = isMusicMuted;

  musicToggle.textContent = isMusicMuted ? "🔇" : "🔊";
  musicToggle.setAttribute(
    "aria-label",
    isMusicMuted ? "Activar música" : "Silenciar música",
  );
  musicToggle.title = isMusicMuted ? "Activar música" : "Silenciar música";
});

backgroundMusic.volume = 0.25;

function startBackgroundMusic() {
  backgroundMusic.play().catch(console.error);
}

const treasureContainer = document.getElementById("treasure-container");

let treasureVisible = false;
// Mostrar el cofre.
socket.on("treasureSpawned", () => {
  treasureVisible = true;
  treasureContainer.hidden = false;
});

// Ocultar el cofre cuando alguien lo recoge.
socket.on("treasureClaimed", ({ playerName, reward }) => {
  treasureVisible = false;
  treasureContainer.hidden = true;

  console.log(`${playerName} ha conseguido ${reward} puntos.`);
});
treasureContainer.addEventListener("click", () => {
  if (!isRegistered || !treasureVisible) return;

  socket.emit("claimTreasure");
});
let isRegistered = false;
let lastPlayers = [];
let dangerousSlots = [];
let clickCooldownUntil = 0;

setupPlayerRegister(socket, () => {
  isRegistered = true;
  startBackgroundMusic();
});

const resetButton = document.getElementById("reset-button");
const victoryResetButton = document.getElementById("victory-reset-button");

let hasVotedReset = false;

function requestReset() {
  if (!isRegistered || hasVotedReset) return;

  hasVotedReset = true;

  resetButton.disabled = true;
  victoryResetButton.disabled = true;

  socket.emit("requestReset");
}

resetButton.addEventListener("click", requestReset);
victoryResetButton.addEventListener("click", requestReset);

socket.on("resetVoteUpdate", ({ votes, totalPlayers }) => {
  const text = `Reiniciar (${votes}/${totalPlayers})`;

  resetButton.textContent = text;
  victoryResetButton.textContent = text;
});

socket.on("gameReset", (boss) => {
  console.log("Partida reiniciada.");

  hasVotedReset = false;

  resetButton.disabled = false;
  victoryResetButton.disabled = false;

  resetButton.textContent = "Reiniciar";
  victoryResetButton.textContent = "Reiniciar";

  document.getElementById("game-completed").hidden = true;

  renderBoss(boss);
});

socket.on("gameCompleted", () => {
  document.getElementById("game-completed").hidden = false;
});

console.log("Cliente conectado a Socket.IO");

const bossContainer = document.getElementById("boss-container");

bossContainer.addEventListener("click", () => {
  if (!isRegistered) return;
  if (Date.now() < clickCooldownUntil) return;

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
  lastPlayers = players;
  console.log("Jugadores recibidos:", players);

  renderPlayers(players, socket, dangerousSlots);
  renderPlayerList(players);
});

socket.on("connect", () => {
  console.log("Socket conectado:", socket.id);
});

const playersToggle = document.getElementById("players-toggle");
const playersPanel = document.getElementById("players-panel");

playersToggle.addEventListener("click", () => {
  const isHidden = playersPanel.hidden;

  playersPanel.hidden = !isHidden;

  playersToggle.setAttribute("aria-expanded", String(isHidden));
  playersToggle.textContent = isHidden
    ? "☰ Jugadores"
    : "☰ Mostrar jugadores";
});

socket.on("bossAttackWarning", (slots) => {
  dangerousSlots = slots;

  renderPlayers(lastPlayers, socket, dangerousSlots);
});

socket.on("bossAttackEnd", () => {
  dangerousSlots = [];

  renderPlayers(lastPlayers, socket, dangerousSlots);
});

socket.on("playerCooldown", (duration) => {
  clickCooldownUntil = Date.now() + duration;

  const cooldownMessage = document.getElementById("click-cooldown");

  cooldownMessage.hidden = false;
  cooldownMessage.textContent = "¡Aturdido! No puedes atacar.";

  setTimeout(() => {
    if (Date.now() >= clickCooldownUntil) {
      cooldownMessage.hidden = true;
    }
  }, duration);
});
