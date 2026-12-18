import renderBoss from "./js/renderBoss.js";
import setupPlayerRegister from "./js/playerRegister.js";
import renderPlayers from "./js/renderPlayers.js";
import renderPlayerList from "./js/renderPlayerList.js";
import setupMusicEvents from "./js/musicEvents.js";
import setupTreasureEvents from "./js/treasureEvents.js";
import setupResetEvents from "./js/resetEvents.js";

const socket = io();

const startBackgroundMusic = setupMusicEvents();

let isRegistered = false;

let lastPlayers = [];
let dangerousSlots = [];
let clickCooldownUntil = 0;

setupResetEvents(socket, () => isRegistered);
setupTreasureEvents(socket, () => isRegistered);

setupPlayerRegister(socket, () => {
  isRegistered = true;
  startBackgroundMusic();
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
