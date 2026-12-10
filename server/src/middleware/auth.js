// Authentication (UC-01) and role-based access control (NFR 3.1, 3.2).
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { db, DATA_DIR } from '../db.js';
import { ApiError } from '../utils/http.js';

const SECRET_FILE = path.join(DATA_DIR, '.session-secret');

function loadSecret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  if (fs.existsSync(SECRET_FILE)) return fs.readFileSync(SECRET_FILE, 'utf8').trim();
  const s = crypto.randomBytes(48).toString('hex');
  fs.writeFileSync(SECRET_FILE, s, { mode: 0o600 });
  return s;
}

const SECRET = loadSecret();
export const COOKIE_NAME = 'ahg_session';
const SESSION_HOURS = 10;

export function issueSession(res, user) {
  const token = jwt.sign({ sub: user.id, role: user.role }, SECRET, { expiresIn: `${SESSION_HOURS}h` });
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production' && process.env.HTTPS === 'true',
    maxAge: SESSION_HOURS * 3600 * 1000,
    path: '/',
  });
}

export function clearSession(res) {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

export function publicUser(u) {
  return {
    id: u.id,
    email: u.email,
    full_name: u.full_name,
    role: u.role,
    trainer_id: u.trainer_id,
    active: !!u.active,
  };
}

const getUser = db.prepare('SELECT * FROM users WHERE id = ?');

// Only logged-in staff with an active account may continue (UC-01 pre-condition).
export function requireAuth(req, _res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return next(new ApiError(401, 'NOT_AUTHENTICATED'));
  try {
    const payload = jwt.verify(token, SECRET);
    const user = getUser.get(payload.sub);
    if (!user || !user.active) return next(new ApiError(401, 'NOT_AUTHENTICATED'));
    req.user = user;
    next();
  } catch {
    next(new ApiError(401, 'NOT_AUTHENTICATED'));
  }
}

// Manager has full access (NFR 3.2). Other roles must be listed explicitly.
export const requireRole = (...roles) => (req, _res, next) => {
  if (req.user.role === 'manager' || roles.includes(req.user.role)) return next();
  next(new ApiError(403, 'FORBIDDEN'));
};

export const managerOnly = requireRole('manager');
