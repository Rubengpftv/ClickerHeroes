function getSlotCount(playerCount) {
  if (playerCount <= 1) return 3;
  if (playerCount === 2) return 6;

  return 15;
}

export default getSlotCount;