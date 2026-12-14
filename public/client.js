const socket = io();
const playerName = prompt("Introduce tu nombre de jugador:");

socket.emit("registerPlayer", playerName);

socket.on("registrationError", (message) => {
  alert(message);
});

console.log("Cliente conectado a Socket.IO");

document.addEventListener("click", () => {
  socket.emit("playerClick");
});

socket.on("playerClick", (playerId) => {
  console.log("Otro jugador ha hecho click:", playerId);
});
socket.on("bossUpdate", (boss) => {
  console.log("Boss recibido:", boss);
});
