// SQLite connection and schema.
// Uses Node.js's built-in SQLite module (node:sqlite), so no native package has to be
// compiled during `npm install` - this works the same on Windows, macOS and Linux (Node 22.13+).
// Database file: server/data/abu-homs-gym.db
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// On Vercel only /tmp is writable, so the database lives there (it resets when the instance restarts).
export const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'abu-homs-gym', 'data')
  : path.resolve(__dirname, '..', 'data');
export const DB_PATH = path.join(DATA_DIR, 'abu-homs-gym.db');

fs.mkdirSync(DATA_DIR, { recursive: true });

// Bump when the schema changes. An older demo database is rebuilt automatically
// (it is recreated with fresh demo data on the next start).
export const SCHEMA_VERSION = 2;

function openDatabase() {
  let d = new DatabaseSync(DB_PATH);
  const hasTables = d.prepare("SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name = 'users'").get().n > 0;
  const version = d.prepare('PRAGMA user_version').get().user_version;
  if (hasTables && version !== SCHEMA_VERSION) {
    d.close();
    for (const f of [DB_PATH, `${DB_PATH}-wal`, `${DB_PATH}-shm`]) if (fs.existsSync(f)) fs.rmSync(f);
    console.log('[db] Old database schema found - it was replaced and demo data will be recreated.');
    d = new DatabaseSync(DB_PATH);
  }
  return d;
}

const raw = openDatabase();
raw.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/**
 * Prepared statement wrapper. When named parameters are passed as an object, only the
 * names that the SQL actually uses are bound (node:sqlite rejects unknown names).
 */
function prepare(sql) {
  const stmt = raw.prepare(sql);
  const names = new Set([...sql.matchAll(/[@:$]([A-Za-z_][A-Za-z0-9_]*)/g)].map((m) => m[1]));
  const bind = (args) => {
    if (args.length === 1 && isPlainObject(args[0])) {
      const obj = {};
      for (const [k, v] of Object.entries(args[0])) if (names.has(k)) obj[k] = v;
      return [obj];
    }
    return args;
  };
  return {
    run: (...args) => stmt.run(...bind(args)),
    get: (...args) => stmt.get(...bind(args)),
    all: (...args) => stmt.all(...bind(args)),
  };
}

let txDepth = 0;

export const db = {
  prepare,
  exec: (sql) => raw.exec(sql),
  // db.transaction(fn) returns a function that runs fn inside BEGIN/COMMIT (ROLLBACK on error).
  transaction: (fn) => (...args) => {
    if (txDepth > 0) return fn(...args);
    raw.exec('BEGIN');
    txDepth++;
    try {
      const result = fn(...args);
      txDepth--;
      raw.exec('COMMIT');
      return result;
    } catch (err) {
      txDepth--;
      raw.exec('ROLLBACK');
      throw err;
    }
  },
  // Consistent copy of the whole database into a new file (used for daily backups).
  backup: async (file) => {
    raw.prepare('VACUUM INTO ?').run(file);
  },
  close: () => raw.close(),
};

const SCHEMA = `
CREATE TABLE IF NOT EXISTS trainers (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  name               TEXT NOT NULL,
  specialization_en  TEXT NOT NULL,
  specialization_ar  TEXT NOT NULL DEFAULT '',
  experience_years   INTEGER NOT NULL CHECK (experience_years >= 0),
  show_on_website    INTEGER NOT NULL DEFAULT 1,
  created_at         TEXT NOT NULL,
  updated_at         TEXT NOT NULL
);

-- Staff accounts only (UC-01). Customers never have accounts (UC-02).
CREATE TABLE IF NOT EXISTS users (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  email          TEXT NOT NULL UNIQUE COLLATE NOCASE, -- login identifier
  password_hash  TEXT NOT NULL,
  full_name      TEXT NOT NULL,
  role           TEXT NOT NULL CHECK (role IN ('manager','employee','trainer')),
  trainer_id     INTEGER REFERENCES trainers(id),
  active         INTEGER NOT NULL DEFAULT 1,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);

-- Plans: name, duration in months, price in EGP (D18). No deletion; show_on_website toggle (C3).
CREATE TABLE IF NOT EXISTS plans (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  name_en          TEXT NOT NULL,
  name_ar          TEXT NOT NULL DEFAULT '',
  duration_months  INTEGER NOT NULL CHECK (duration_months > 0),
  price            INTEGER NOT NULL CHECK (price > 0),
  show_on_website  INTEGER NOT NULL DEFAULT 1,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL
);

-- Offers: display only, never change payment calculations (D5, D24).
CREATE TABLE IF NOT EXISTS offers (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  title_en        TEXT NOT NULL,
  title_ar        TEXT NOT NULL DEFAULT '',
  description_en  TEXT NOT NULL DEFAULT '',
  description_ar  TEXT NOT NULL DEFAULT '',
  start_date      TEXT NOT NULL,
  end_date        TEXT NOT NULL,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL,
  CHECK (end_date >= start_date)
);

-- Member record: name, phone, national ID, start and end dates (Information Req. 1).
CREATE TABLE IF NOT EXISTS members (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name    TEXT NOT NULL,
  phone        TEXT NOT NULL,
  national_id  TEXT NOT NULL UNIQUE,
  plan_id      INTEGER NOT NULL REFERENCES plans(id),
  start_date   TEXT NOT NULL,
  end_date     TEXT NOT NULL,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  created_by   INTEGER REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_members_phone ON members(phone);

-- Membership history: every registration (new) and renewal.
CREATE TABLE IF NOT EXISTS memberships (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id   INTEGER NOT NULL REFERENCES members(id),
  plan_id     INTEGER NOT NULL REFERENCES plans(id),
  type        TEXT NOT NULL CHECK (type IN ('new','renewal')),
  start_date  TEXT NOT NULL,
  end_date    TEXT NOT NULL,
  price       INTEGER NOT NULL,
  created_at  TEXT NOT NULL,
  created_by  INTEGER REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_memberships_member ON memberships(member_id);
CREATE INDEX IF NOT EXISTS idx_memberships_created ON memberships(created_at);

-- Cash payments only (FR-03, UC-05), always linked to a membership.
CREATE TABLE IF NOT EXISTS payments (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id      INTEGER NOT NULL REFERENCES members(id),
  membership_id  INTEGER NOT NULL UNIQUE REFERENCES memberships(id),
  amount         INTEGER NOT NULL CHECK (amount > 0),
  method         TEXT NOT NULL DEFAULT 'cash' CHECK (method = 'cash'),
  paid_at        TEXT NOT NULL,
  recorded_by    INTEGER REFERENCES users(id)
);
CREATE INDEX IF NOT EXISTS idx_payments_paid ON payments(paid_at);

-- Check-in only (FR-04, UC-06). One check-in per member per day (C1).
CREATE TABLE IF NOT EXISTS attendance (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id     INTEGER NOT NULL REFERENCES members(id),
  check_in_date TEXT NOT NULL,
  check_in_time TEXT NOT NULL,
  recorded_by   INTEGER REFERENCES users(id),
  UNIQUE (member_id, check_in_date)
);
CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance(check_in_date);

-- Weekly trainer schedules (UC-07, D7). day_of_week: 0 = Sunday ... 6 = Saturday.
CREATE TABLE IF NOT EXISTS trainer_slots (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  trainer_id   INTEGER NOT NULL REFERENCES trainers(id),
  day_of_week  INTEGER NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time   TEXT NOT NULL,
  end_time     TEXT NOT NULL,
  available    INTEGER NOT NULL DEFAULT 1,
  CHECK (end_time > start_time)
);
CREATE INDEX IF NOT EXISTS idx_slots_trainer ON trainer_slots(trainer_id);

-- Customer inquiries from the website contact form (Business Requirements 1.2). No deletion (C2).
CREATE TABLE IF NOT EXISTS inquiries (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  phone       TEXT NOT NULL,
  message     TEXT NOT NULL,
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','handled')),
  created_at  TEXT NOT NULL,
  handled_at  TEXT,
  handled_by  INTEGER REFERENCES users(id)
);

-- Retention: payment and attendance records must be kept for at least 3 years
-- (Information Req. 2). Deletion is blocked at the database level.
CREATE TRIGGER IF NOT EXISTS no_delete_payments BEFORE DELETE ON payments
BEGIN SELECT RAISE(ABORT, 'Payment records cannot be deleted (3-year retention).'); END;
CREATE TRIGGER IF NOT EXISTS no_delete_attendance BEFORE DELETE ON attendance
BEGIN SELECT RAISE(ABORT, 'Attendance records cannot be deleted (3-year retention).'); END;
CREATE TRIGGER IF NOT EXISTS no_delete_members BEFORE DELETE ON members
BEGIN SELECT RAISE(ABORT, 'Member records cannot be deleted.'); END;
CREATE TRIGGER IF NOT EXISTS no_delete_inquiries BEFORE DELETE ON inquiries
BEGIN SELECT RAISE(ABORT, 'Inquiries cannot be deleted.'); END;
`;

db.exec(SCHEMA);
db.exec(`PRAGMA user_version = ${SCHEMA_VERSION}`);

export function isEmpty() {
  return db.prepare('SELECT COUNT(*) AS n FROM users').get().n === 0;
}
