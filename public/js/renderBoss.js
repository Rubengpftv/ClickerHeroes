function renderBoss(boss) {
  document.getElementById("boss-name").textContent = boss.name;

  const avatar = document.getElementById("boss-avatar");
  
  if (avatar.getAttribute("src") !== boss.avatar) {
    avatar.src = boss.avatar;
  }
  avatar.style.transform = `scale(${boss.scale ?? 1})`;

  document.getElementById("boss-hp").textContent =
    `${boss.hp} / ${boss.maxhp} HP`;

  const healthPercentage = (boss.hp / boss.maxhp) * 100;

  document.getElementById("boss-health-bar").style.width =
    `${healthPercentage}%`;
}

export default renderBoss;
