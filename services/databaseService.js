const fs = require("node:fs");
const { join } = require("node:path");

const dbPath = join(__dirname, "../db.json");

function loadDatabase() {
  return JSON.parse(fs.readFileSync(dbPath, "utf8"));
}

function saveDatabase(db) {
  fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
}

module.exports = { loadDatabase, saveDatabase };
