// UC-07: Manager adds/edits plans and prices (O1). No deletion; "Show on website" toggle (C3).
// Employees can read plans because registration/renewal needs them (FR-02).
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole, managerOnly } from '../middleware/auth.js';
import { handle, notFound, bool } from '../utils/http.js';
import { validate, rules, clean } from '../utils/validation.js';
import { nowStamp } from '../utils/dates.js';

const router = Router();
router.use(requireAuth);

const schema = {
  name_en: [rules.required, rules.text(60)],
  name_ar: [rules.optionalText(60)],
  duration_months: [rules.positiveInt],
  price: [rules.positiveInt],
};

router.get(
  '/',
  requireRole('employee'),
  handle((req, res) => {
    const offeredOnly = req.query.offered === '1';
    const items = db
      .prepare(`SELECT * FROM plans ${offeredOnly ? 'WHERE show_on_website = 1' : ''} ORDER BY duration_months, id`)
      .all();
    res.json({ items });
  })
);

router.post(
  '/',
  managerOnly,
  handle((req, res) => {
    validate(req.body, schema);
    const b = req.body;
    const stamp = nowStamp();
    const r = db
      .prepare(
        `INSERT INTO plans (name_en, name_ar, duration_months, price, show_on_website, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(clean(b.name_en), clean(b.name_ar || ''), Number(b.duration_months), Number(b.price), b.show_on_website === undefined ? 1 : bool(b.show_on_website) ? 1 : 0, stamp, stamp);
    res.status(201).json({ plan: db.prepare('SELECT * FROM plans WHERE id = ?').get(r.lastInsertRowid) });
  })
);

router.put(
  '/:id',
  managerOnly,
  handle((req, res) => {
    const id = Number(req.params.id);
    if (!db.prepare('SELECT id FROM plans WHERE id = ?').get(id)) throw notFound('PLAN_NOT_FOUND');
    validate(req.body, schema);
    const b = req.body;
    db.prepare(
      `UPDATE plans SET name_en = ?, name_ar = ?, duration_months = ?, price = ?, show_on_website = ?, updated_at = ? WHERE id = ?`
    ).run(clean(b.name_en), clean(b.name_ar || ''), Number(b.duration_months), Number(b.price), bool(b.show_on_website) ? 1 : 0, nowStamp(), id);
    res.json({ plan: db.prepare('SELECT * FROM plans WHERE id = ?').get(id) });
  })
);

export default router;
