import renderBoss from "./js/renderBoss.js";
import setupPlayerRegister from "./js/playerRegister.js";
import renderPlayers from "./js/renderPlayers.js";
import renderPlayerList from "./js/renderPlayerList.js";
import setupMusicEvents from "./js/musicEvents.js";
import setupTreasureEvents from "./js/treasureEvents.js";
import setupResetEvents from "./js/resetEvents.js";
import setupBossEvents from "./js/bossEvents.js";
import setupCombatEvents from "./js/combatEvents.js";

const socket = io();

const startBackgroundMusic = setupMusicEvents();

let isRegistered = false;

let lastPlayers = [];
let dangerousSlots = [];

setupResetEvents(socket, () => isRegistered);
setupTreasureEvents(socket, () => isRegistered);
setupBossEvents(socket);
setupCombatEvents(socket, () => isRegistered);

setupPlayerRegister(socket, () => {
  isRegistered = true;
  startBackgroundMusic();
});

console.log("Cliente conectado a Socket.IO");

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