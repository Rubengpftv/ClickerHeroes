import renderPlayers from "./renderPlayers.js";
import renderPlayerList from "./renderPlayerList.js";

/**
 * PLAYER EVENTS
 * Gestiona las actualizaciones de jugadores recibidas del servidor:
 * ranking, lista de jugadores y estados de peligro durante los ataques.
 */

function setupPlayerEvents(socket) {
  let lastPlayers = [];
  let dangerousSlots = [];

  // Recibir y representar la lista actualizada de jugadores.
  socket.on("playersUpdate", (players) => {
    lastPlayers = players;

    console.log("Jugadores recibidos:", players);

    renderPlayers(players, socket, dangerousSlots);
    renderPlayerList(players);
  });

  // Marcar los slots afectados por el ataque del boss.
  socket.on("bossAttackWarning", (slots) => {
    dangerousSlots = slots;

    renderPlayers(lastPlayers, socket, dangerousSlots);
  });

  // Quitar las marcas de peligro cuando termina el ataque.
  socket.on("bossAttackEnd", () => {
    dangerousSlots = [];

    renderPlayers(lastPlayers, socket, dangerousSlots);
  });

  // Informar de la conexión Socket.IO.
  socket.on("connect", () => {
    console.log("Socket conectado:", socket.id);
  });
}

export default setupPlayerEvents;
