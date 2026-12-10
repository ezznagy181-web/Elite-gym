// Permanent demo login accounts (one per documented staff role).
// - Created by the seeder every time demo data is reset (`npm run seed`).
// - Checked on every server start: a missing demo account is recreated automatically.
//   Existing accounts are left as they are, so the Manager's approved actions (editing,
//   deactivating, password changes) keep working; resetting the demo data restores the defaults.
import bcrypt from 'bcryptjs';
import { nowStamp } from './utils/dates.js';

export const DEMO_ACCOUNTS = [
  { email: 'manager@abuhomsgym.demo', password: 'AbuHoms#Manager2026', full_name: 'Captain Homs', role: 'manager' },
  { email: 'employee@abuhomsgym.demo', password: 'AbuHoms#Desk2026', full_name: 'Mona Samir', role: 'employee' },
  // Linked to the trainer record "Tarek Mohamed" (D25: each trainer account has a trainer record).
  { email: 'trainer@abuhomsgym.demo', password: 'AbuHoms#Coach2026', full_name: 'Tarek Mohamed', role: 'trainer', trainer_name: 'Tarek Mohamed' },
];

function findTrainerId(db, name) {
  const byName = db
    .prepare('SELECT t.id FROM trainers t WHERE t.name = ? AND NOT EXISTS (SELECT 1 FROM users u WHERE u.trainer_id = t.id)')
    .get(name);
  if (byName) return byName.id;
  const free = db
    .prepare('SELECT t.id FROM trainers t WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.trainer_id = t.id) ORDER BY t.id LIMIT 1')
    .get();
  return free ? free.id : null;
}

/** Creates any missing demo account. Returns the list of accounts that were created. */
export function ensureDemoAccounts(db) {
  const created = [];
  const stamp = nowStamp();
  for (const acc of DEMO_ACCOUNTS) {
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(acc.email)) continue;
    let trainerId = null;
    if (acc.role === 'trainer') {
      trainerId = findTrainerId(db, acc.trainer_name);
      if (!trainerId) continue; // no trainer record available to link
    }
    db.prepare(
      `INSERT INTO users (email, password_hash, full_name, role, trainer_id, active, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
    ).run(acc.email, bcrypt.hashSync(acc.password, 10), acc.full_name, acc.role, trainerId, stamp, stamp);
    created.push(acc.email);
  }
  return created;
}
