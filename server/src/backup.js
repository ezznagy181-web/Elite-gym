// NFR 2.2: daily backup of the database. Keeps the latest 30 daily backups (C4).
import fs from 'node:fs';
import path from 'node:path';
import { DATA_DIR } from './db.js';
import { today } from './utils/dates.js';

export const BACKUP_DIR = path.join(path.dirname(DATA_DIR), 'backups');
const KEEP = 30;
const PREFIX = 'abu-homs-gym-';

async function runBackup(db) {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });
  const file = path.join(BACKUP_DIR, `${PREFIX}${today()}.db`);
  if (fs.existsSync(file)) return; // today's backup already exists
  await db.backup(file);
  console.log(`[backup] Daily backup created: ${path.basename(file)}`);

  const backups = fs
    .readdirSync(BACKUP_DIR)
    .filter((f) => f.startsWith(PREFIX) && f.endsWith('.db'))
    .sort(); // dates sort chronologically
  for (const old of backups.slice(0, Math.max(0, backups.length - KEEP))) {
    fs.rmSync(path.join(BACKUP_DIR, old));
    console.log(`[backup] Removed old backup: ${old}`);
  }
}

export function startDailyBackups(db) {
  const run = () => runBackup(db).catch((e) => console.error('[backup] failed:', e.message));
  run();
  // Check every hour; a new file is created once per calendar day.
  setInterval(run, 60 * 60 * 1000).unref();
}
