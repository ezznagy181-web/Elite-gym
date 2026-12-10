// UC-07: Manager adds/edits offers (O2). Offers are display-only on the website and never
// change payment calculations (D5). An offer is active while today is within its dates (D24).
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, managerOnly } from '../middleware/auth.js';
import { handle, notFound, badRequest } from '../utils/http.js';
import { validate, rules, clean } from '../utils/validation.js';
import { nowStamp, today } from '../utils/dates.js';

const router = Router();
router.use(requireAuth, managerOnly);

const schema = {
  title_en: [rules.required, rules.text(100)],
  title_ar: [rules.optionalText(100)],
  description_en: [rules.optionalText(500)],
  description_ar: [rules.optionalText(500)],
  start_date: [rules.date],
  end_date: [rules.date],
};

function check(b) {
  validate(b, schema);
  if (b.end_date < b.start_date) throw badRequest('VALIDATION_ERROR', { fields: { end_date: 'END_BEFORE_START' } });
}

const withStatus = (o) => {
  const t = today();
  return { ...o, status: o.start_date > t ? 'upcoming' : o.end_date < t ? 'ended' : 'active' };
};

router.get(
  '/',
  handle((_req, res) => {
    res.json({ items: db.prepare('SELECT * FROM offers ORDER BY start_date DESC, id DESC').all().map(withStatus) });
  })
);

router.post(
  '/',
  handle((req, res) => {
    check(req.body);
    const b = req.body;
    const stamp = nowStamp();
    const r = db
      .prepare(
        `INSERT INTO offers (title_en, title_ar, description_en, description_ar, start_date, end_date, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(clean(b.title_en), clean(b.title_ar || ''), clean(b.description_en || ''), clean(b.description_ar || ''), b.start_date, b.end_date, stamp, stamp);
    res.status(201).json({ offer: withStatus(db.prepare('SELECT * FROM offers WHERE id = ?').get(r.lastInsertRowid)) });
  })
);

router.put(
  '/:id',
  handle((req, res) => {
    const id = Number(req.params.id);
    if (!db.prepare('SELECT id FROM offers WHERE id = ?').get(id)) throw notFound('OFFER_NOT_FOUND');
    check(req.body);
    const b = req.body;
    db.prepare(
      `UPDATE offers SET title_en = ?, title_ar = ?, description_en = ?, description_ar = ?, start_date = ?, end_date = ?, updated_at = ? WHERE id = ?`
    ).run(clean(b.title_en), clean(b.title_ar || ''), clean(b.description_en || ''), clean(b.description_ar || ''), b.start_date, b.end_date, nowStamp(), id);
    res.json({ offer: withStatus(db.prepare('SELECT * FROM offers WHERE id = ?').get(id)) });
  })
);

export default router;
