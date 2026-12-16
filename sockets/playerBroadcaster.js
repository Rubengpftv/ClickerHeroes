// Prepara y envía la lista de jugadores con su estado de conexión.
function broadcastPlayers(io, players, connectedPlayers) {
  const playersList = players.map((player) => {
    const connectedPlayer = connectedPlayers.find(
      (connected) => connected.id === player.id,
    );

    return {
      ...player,
      slot: connectedPlayer?.slot ?? null,
      online: Boolean(connectedPlayer),
    };
  });

  playersList.sort((a, b) => b.score - a.score);

  console.log(
    "Estado de jugadores:",
    playersList.map((player) => ({
      name: player.name,
      avatar: player.avatar,
      score: player.score,
      online: player.online,
    })),
  );

  io.emit("playersUpdate", playersList);
}

module.exports = broadcastPlayers;
