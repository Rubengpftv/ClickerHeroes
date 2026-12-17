function damageBoss(boss, damage = 1) {
  if (boss.hp <= 0) {
    return { boss, defeated: true };
  }

  boss.hp = Math.max(0, Number((boss.hp - damage).toFixed(2)));
  return {
    boss,
    defeated: boss.hp === 0,
  };
}

module.exports = { damageBoss };
