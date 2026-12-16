function setupPlayerRegister(socket, onRegistered) {
  let selectedAvatar = null;

  const avatarForm = document.getElementById("avatar-form");
  const playerNameInput = document.getElementById("player-name");
  const avatarOptions = document.getElementById("avatar-options");
  const avatarModal = document.getElementById("avatar-modal");

  avatarOptions.addEventListener("click", (event) => {
    const button = event.target.closest("[data-avatar]");

    if (!button) return;

    selectedAvatar = button.dataset.avatar;
    avatarOptions.querySelectorAll("button").forEach((button) => {
      button.classList.remove("selected");
    });

    button.classList.add("selected");
    console.log("Personaje seleccionado:", selectedAvatar);
  });

  avatarForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const playerName = playerNameInput.value.trim();

    if (!selectedAvatar) {
      alert("Selecciona un personaje");
      return;
    }

    if (!socket.connected) {
      alert("Esperando conexión con el servidor...");
      return;
    }

    socket.emit("registerPlayer", {
      name: playerName,
      avatar: selectedAvatar,
    });
  });

  socket.on("registrationSuccess", () => {
    avatarModal.hidden = true;
    onRegistered();
    console.log("Registro completado. Ya puedes jugar.");
  });

  socket.on("registrationError", (message) => {
    alert(message);
    console.error("Error de registro:", message);
  });
}

export default setupPlayerRegister;
