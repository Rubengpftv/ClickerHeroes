function damageBoss(boss, damage = 1) {
  boss.hp = Math.max(0, boss.hp - damage);

  return boss;
}

module.exports = { damageBoss };