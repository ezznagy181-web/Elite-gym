// UC-01 Log In, logout, current user, change own password (D3).
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../db.js';
import { issueSession, clearSession, requireAuth, publicUser, COOKIE_NAME } from '../middleware/auth.js';
import { ApiError, handle } from '../utils/http.js';
import { validate, rules } from '../utils/validation.js';
import { nowStamp } from '../utils/dates.js';

const router = Router();

router.post(
  '/login',
  handle((req, res) => {
    // UC-01: staff log in with their e-mail address and password.
    const { email, password } = req.body || {};
    if (!email || !password) throw new ApiError(400, 'INVALID_CREDENTIALS');
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email).trim().toLowerCase());
    // UC-01 2a: wrong data -> error message
    if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
      throw new ApiError(401, 'INVALID_CREDENTIALS');
    }
    // UC-01 pre-condition: the user has an active account
    if (!user.active) throw new ApiError(403, 'ACCOUNT_INACTIVE');
    issueSession(res, user);
    res.json({ user: publicUser(user) });
  })
);

router.post('/logout', (_req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

// Returns { user: null } (not 401) when nobody is logged in, so public pages stay quiet.
router.get('/me', (req, res, next) => {
  if (!req.cookies?.[COOKIE_NAME]) return res.json({ user: null });
  requireAuth(req, res, (err) => {
    if (err) return res.json({ user: null });
    res.json({ user: publicUser(req.user) });
  });
});

router.post(
  '/change-password',
  requireAuth,
  handle((req, res) => {
    const { current_password, new_password } = req.body || {};
    if (!current_password || !bcrypt.compareSync(String(current_password), req.user.password_hash)) {
      throw new ApiError(400, 'WRONG_CURRENT_PASSWORD');
    }
    validate(req.body, { new_password: [rules.password] });
    const hash = bcrypt.hashSync(new_password, 10);
    db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?').run(hash, nowStamp(), req.user.id);
    res.json({ ok: true });
  })
);

export default router;
