import fs from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const dbPath = process.env.DB_PATH || join(__dirname, "../db.json");

function loadDatabase() {
  return JSON.parse(fs.readFileSync(dbPath, "utf8"));
}

function saveDatabase(db) {
  const tempPath = `${dbPath}.tmp`;

  const json = JSON.stringify(db, null, 2);

  if (!json) {
    throw new Error("No se pudo serializar la base de datos");
  }

  fs.writeFileSync(tempPath, json, "utf8");

  fs.renameSync(tempPath, dbPath);
}

export { loadDatabase, saveDatabase };
