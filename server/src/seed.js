// CLI: `npm run seed` -> deletes the database and recreates it with demo data.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbFile = path.resolve(__dirname, '..', 'data', 'abu-homs-gym.db');

if (process.argv.includes('--reset')) {
  for (const f of [dbFile, `${dbFile}-wal`, `${dbFile}-shm`]) {
    if (fs.existsSync(f)) fs.rmSync(f);
  }
  console.log('Existing database removed.');
}

const { db, isEmpty } = await import('./db.js');
const { runSeed } = await import('./seedData.js');

if (!isEmpty()) {
  console.log('Database already contains data. Use `npm run seed` (with --reset) to start over.');
} else {
  const counts = runSeed(db);
  console.log(`Demo data created: ${counts.members} members, ${counts.payments} payments, ${counts.attendance} check-ins.`);
}
db.close();
