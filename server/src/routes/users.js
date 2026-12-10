// Staff accounts (A8, D2): the Manager creates, edits and deactivates employee and trainer
// accounts. Deactivated accounts cannot log in (UC-01 pre-condition). Each trainer account
// is linked to one trainer record (D25).
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
import { requireAuth, managerOnly, publicUser } from '../middleware/auth.js';
import { handle, badRequest, notFound, conflict, ApiError, bool } from '../utils/http.js';
import { validate, rules, clean } from '../utils/validation.js';
import { nowStamp } from '../utils/dates.js';

const router = Router();
router.use(requireAuth, managerOnly);

const SELECT = `SELECT u.*, t.name AS trainer_name FROM users u LEFT JOIN trainers t ON t.id = u.trainer_id`;
const shape = (u) => ({ ...publicUser(u), trainer_name: u.trainer_name, created_at: u.created_at });

function checkRoleAndTrainer(body, ignoreUserId = 0) {
  if (!['employee', 'trainer'].includes(body.role)) {
    throw badRequest('VALIDATION_ERROR', { fields: { role: 'INVALID_ROLE' } });
  }
  if (body.role === 'trainer') {
    const tid = Number(body.trainer_id);
    if (!tid || !db.prepare('SELECT id FROM trainers WHERE id = ?').get(tid)) {
      throw badRequest('VALIDATION_ERROR', { fields: { trainer_id: 'REQUIRED' } });
    }
    const taken = db.prepare('SELECT id FROM users WHERE trainer_id = ? AND id <> ?').get(tid, ignoreUserId);
    if (taken) throw badRequest('VALIDATION_ERROR', { fields: { trainer_id: 'TRAINER_HAS_ACCOUNT' } });
    return tid;
  }
  return null;
}

router.get(
  '/',
  handle((_req, res) => {
    res.json({ items: db.prepare(`${SELECT} ORDER BY CASE u.role WHEN 'manager' THEN 0 WHEN 'employee' THEN 1 ELSE 2 END, u.id`).all().map(shape) });
  })
);

router.post(
  '/',
  handle((req, res) => {
    validate(req.body, {
      full_name: [rules.required, rules.name],
      email: [rules.required, rules.email],
      password: [rules.password],
    });
    const trainerId = checkRoleAndTrainer(req.body);
    const email = clean(req.body.email).toLowerCase();
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      throw badRequest('VALIDATION_ERROR', { fields: { email: 'EMAIL_TAKEN' } });
    }
    const stamp = nowStamp();
    const r = db
      .prepare(
        `INSERT INTO users (email, password_hash, full_name, role, trainer_id, active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
      )
      .run(email, bcrypt.hashSync(req.body.password, 10), clean(req.body.full_name), req.body.role, trainerId, stamp, stamp);
    res.status(201).json({ user: shape(db.prepare(`${SELECT} WHERE u.id = ?`).get(r.lastInsertRowid)) });
  })
);

router.put(
  '/:id',
  handle((req, res) => {
    const id = Number(req.params.id);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!user) throw notFound('USER_NOT_FOUND');
    // The manager account is not editable here; the manager changes his own password in Settings.
    if (user.role === 'manager') throw new ApiError(403, 'CANNOT_EDIT_MANAGER');
    validate(req.body, {
      full_name: [rules.required, rules.name],
      email: [rules.required, rules.email],
      ...(req.body.password ? { password: [rules.password] } : {}),
    });
    const trainerId = checkRoleAndTrainer(req.body, id);
    const email = clean(req.body.email).toLowerCase();
    if (db.prepare('SELECT id FROM users WHERE email = ? AND id <> ?').get(email, id)) {
      throw badRequest('VALIDATION_ERROR', { fields: { email: 'EMAIL_TAKEN' } });
    }
    const active = req.body.active === undefined ? user.active : bool(req.body.active) ? 1 : 0;
    db.prepare(
      `UPDATE users SET full_name = ?, email = ?, role = ?, trainer_id = ?, active = ?, updated_at = ? WHERE id = ?`
    ).run(clean(req.body.full_name), email, req.body.role, trainerId, active, nowStamp(), id);
    if (req.body.password) {
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(req.body.password, 10), id);
    }
    res.json({ user: shape(db.prepare(`${SELECT} WHERE u.id = ?`).get(id)) });
  })
);

// Deactivate / reactivate
router.patch(
  '/:id/active',
  handle((req, res) => {
    const id = Number(req.params.id);
    const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    if (!user) throw notFound('USER_NOT_FOUND');
    if (user.role === 'manager') throw conflict('CANNOT_EDIT_MANAGER');
    db.prepare('UPDATE users SET active = ?, updated_at = ? WHERE id = ?').run(req.body?.active ? 1 : 0, nowStamp(), id);
    res.json({ user: shape(db.prepare(`${SELECT} WHERE u.id = ?`).get(id)) });
  })
);

export default router;
