// Abu Homs Gym - API server (Node.js + Express + SQLite), NFR 1.2.
import app from './app.js';
import { db } from './db.js';
import { startDailyBackups } from './backup.js';

const PORT = Number(process.env.PORT) || 4000;

app.listen(PORT, () => {
  console.log(`Abu Homs Gym API running on http://localhost:${PORT}`);
  startDailyBackups(db);
});
