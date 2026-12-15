//funcionde normalizacion para las tildes en nombre sy caracteres especiales
function normalizeName(name) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

module.exports = normalizeName;
