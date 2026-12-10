// Public website data (FR-01, UC-02) - no login required.
// Only plans/trainers marked "Show on website" (C3) and currently active offers (UC-02 2a) are returned.
import { Router } from 'express';
import { db } from '../db.js';
import { handle } from '../utils/http.js';
import { validate, rules, clean } from '../utils/validation.js';
import { today, nowStamp } from '../utils/dates.js';

const router = Router();

router.get(
  '/plans',
  handle((_req, res) => {
    res.json({
      items: db
        .prepare('SELECT id, name_en, name_ar, duration_months, price FROM plans WHERE show_on_website = 1 ORDER BY duration_months, id')
        .all(),
    });
  })
);

router.get(
  '/offers',
  handle((_req, res) => {
    const t = today();
    res.json({
      items: db
        .prepare(
          `SELECT id, title_en, title_ar, description_en, description_ar, start_date, end_date
           FROM offers WHERE start_date <= ? AND end_date >= ? ORDER BY end_date`
        )
        .all(t, t),
    });
  })
);

router.get(
  '/trainers',
  handle((_req, res) => {
    const trainers = db
      .prepare(
        'SELECT id, name, specialization_en, specialization_ar, experience_years FROM trainers WHERE show_on_website = 1 ORDER BY id'
      )
      .all();
    const slots = db.prepare('SELECT trainer_id, day_of_week, start_time, end_time, available FROM trainer_slots ORDER BY day_of_week, start_time').all();
    res.json({ items: trainers.map((t) => ({ ...t, slots: slots.filter((s) => s.trainer_id === t.id) })) });
  })
);

// Contact form (Business Requirements 1.2): name, phone, message (D26).
router.post(
  '/inquiries',
  handle((req, res) => {
    validate(req.body, {
      name: [rules.required, rules.name],
      phone: [rules.required, rules.phone],
      message: [rules.required, rules.text(1000)],
    });
    db.prepare('INSERT INTO inquiries (name, phone, message, status, created_at) VALUES (?, ?, ?, ?, ?)').run(
      clean(req.body.name),
      clean(req.body.phone),
      clean(req.body.message),
      'new',
      nowStamp()
    );
    res.status(201).json({ ok: true });
  })
);

export default router;
