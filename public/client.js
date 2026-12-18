/*
   IMPORTS
*/

import setupPlayerRegister from "./js/playerRegister.js";

import setupMusicEvents from "./js/musicEvents.js";
import setupTreasureEvents from "./js/treasureEvents.js";
import setupResetEvents from "./js/resetEvents.js";
import setupBossEvents from "./js/bossEvents.js";
import setupCombatEvents from "./js/combatEvents.js";
import setupPlayerEvents from "./js/playerEvents.js";
import setupUIEvents from "./js/uiEvents.js";

/*
   SOCKET CONNECTION
   Inicialización de la conexión con el servidor Socket.IO.
 */

const socket = io();

/*
   CLIENT STATE
   Variables que representan el estado general del cliente.
 */

// Indica si el jugador ha completado correctamente el registro.
let isRegistered = false;

/* 
   MUSIC INITIALIZATION
   Configuración de la música de fondo.
*/

// Inicializar los controles de música y obtener su función de inicio.
const startBackgroundMusic = setupMusicEvents();

/* 
   EVENT INITIALIZATION
   Registro de los módulos encargados de gestionar los eventos.
*/

// Eventos relacionados con el sistema de reinicio.
setupResetEvents(socket, () => isRegistered);

// Eventos relacionados con la aparición y recogida de cofres.
setupTreasureEvents(socket, () => isRegistered);

// Eventos relacionados con los bosses.
setupBossEvents(socket);

// Eventos relacionados con el combate.
setupCombatEvents(socket, () => isRegistered);

// Eventos relacionados con los jugadores y el ranking.
setupPlayerEvents(socket);

// Eventos generales de la interfaz.
setupUIEvents();

/*
   PLAYER REGISTRATION
   Inicialización del sistema de registro de jugadores.
*/

// Cuando el registro termina correctamente, actualizar el estado
// del cliente e iniciar la música de fondo.
setupPlayerRegister(socket, () => {
  isRegistered = true;
  startBackgroundMusic();
});

/*
   CLIENT STARTUP
   Confirmación de la inicialización del cliente.
*/

console.log("Cliente conectado a Socket.IO");
