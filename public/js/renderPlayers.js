//Aqui esta la logica de creacion de los slots, si hay 1 player, 3 slots, si hay 2 o 3 6 slots, si hay 4 o mas 15 slots
import getSlotCount from "../shared/slotService.js";

function buildSlots(players) {
  const slotCount = getSlotCount(players.length);

  const slots = Array.from({ length: slotCount }, (_, index) => {
    const player = players.find((player) => player.slot === index);

    return {
      id: index,
      player: player || null,
      occupied: Boolean(player),
    };
  });

  return slots;
}
//Esta funcion calcula la sposiciones de caada slot
function calculateSlotPositions(slots) {
  const centerX = 50;
  const bossY = 28;

  const nearRadiusX = 28;
  const nearRadiusY = 32;

  const farRadiusX = 53;
  const farRadiusY = 55;

  if (slots.length === 6) {
    const positions = [
      { x: 30, y: 58 },
      { x: 30, y: 76 },
      { x: 50, y: 58 },
      { x: 50, y: 76 },
      { x: 70, y: 58 },
      { x: 70, y: 76 },
    ];

    return slots.map((slot, index) => ({
      ...slot,
      ...positions[index],
    }));
  }

  const positions = [];

  // Ángulos simétricos según el número de slots
  const angles =
    slots.length === 1
      ? [0]
      : Array.from(
          { length: slots.length },
          (_, i) => -65 + (130 / (slots.length - 1)) * i,
        );

  angles.forEach((angle, index) => {
    const radians = (angle * Math.PI) / 180;
    const isFar = index % 2 !== 0;

    const radiusX = isFar ? farRadiusX : nearRadiusX;
    const radiusY = isFar ? farRadiusY : nearRadiusY;

    positions.push({
      x: centerX + radiusX * Math.sin(radians),
      y: bossY + radiusY * Math.cos(radians),
    });
  });

  return slots.map((slot, index) => ({
    ...slot,
    ...positions[index],
  }));
}

//Esta funcion pinta los players en pantalla
function renderPlayers(players, socket, dangerousSlots = []) {
  const playersContainer = document.getElementById("players-container");

  const onlinePlayers = players.filter((player) => player.online);
  const slots = calculateSlotPositions(buildSlots(onlinePlayers));

  playersContainer.innerHTML = "";

  slots.forEach((slot) => {
    const slotElement = document.createElement("div");

    slotElement.classList.add("player-slot");

    if (dangerousSlots.includes(slot.id)) {
      slotElement.classList.add("danger");
    }

    slotElement.style.left = `${slot.x}%`;
    slotElement.style.top = `${slot.y}%`;
    slotElement.style.transform = "translate(-50%, -50%)";

    if (slot.occupied) {
      slotElement.classList.add("occupied");

      const avatarElement = document.createElement("img");
      avatarElement.classList.add("player-avatar");
      avatarElement.src = `/Imagenes/${slot.player.avatar}.gif`;
      avatarElement.alt = slot.player.avatar;

      slotElement.appendChild(avatarElement);

      // Nombre del jugador debajo del avatar.
      const nameElement = document.createElement("span");
      nameElement.classList.add("player-name");
      nameElement.textContent = slot.player.name;

      slotElement.appendChild(nameElement);
    } else {
      slotElement.classList.add("empty");

      const addButton = document.createElement("button");
      addButton.textContent = "+";

      addButton.addEventListener("click", () => {
        socket.emit("movePlayer", slot.id);
      });

      slotElement.appendChild(addButton);
    }

    playersContainer.appendChild(slotElement);
  });
}

export default renderPlayers;
