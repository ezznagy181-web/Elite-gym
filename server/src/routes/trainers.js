// UC-07: Manager adds/edits trainer records (O3) and weekly schedules (O4).
// Trainer fields: Name, Specialization, Experience only (D6). No deletion of trainer records;
// "Show on website" toggle (C3).
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, managerOnly } from '../middleware/auth.js';
import { handle, notFound, badRequest, trainerCode, parseCode, bool } from '../utils/http.js';
import { validate, rules, clean } from '../utils/validation.js';
import { nowStamp } from '../utils/dates.js';

const router = Router();
router.use(requireAuth, managerOnly);

const schema = {
  name: [rules.required, rules.name],
  specialization_en: [rules.required, rules.text(60)],
  specialization_ar: [rules.optionalText(60)],
  experience_years: [rules.nonNegativeInt],
};

const slotSchema = {
  day_of_week: [(v) => (Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 6 && v !== '' ? null : 'INVALID_DAY')],
  start_time: [rules.time],
  end_time: [rules.time],
};

export const shapeTrainer = (t) => t && { ...t, code: trainerCode(t.id) };
const slotsFor = db.prepare('SELECT * FROM trainer_slots WHERE trainer_id = ? ORDER BY day_of_week, start_time');

function checkSlot(b, trainerId, ignoreId = 0) {
  validate(b, slotSchema);
  if (b.end_time <= b.start_time) throw badRequest('VALIDATION_ERROR', { fields: { end_time: 'END_BEFORE_START' } });
  const overlap = db
    .prepare(
      `SELECT id FROM trainer_slots WHERE trainer_id = ? AND day_of_week = ? AND id <> ?
       AND start_time < ? AND end_time > ?`
    )
    .get(trainerId, Number(b.day_of_week), ignoreId, b.end_time, b.start_time);
  if (overlap) throw badRequest('SLOT_OVERLAP');
}

router.get(
  '/',
  handle((req, res) => {
    const s = String(req.query.search || '').trim();
    const params = {};
    let w = '';
    if (s) {
      params.like = `%${s}%`;
      params.id = parseCode(s, 'TID') ?? -1;
      w = 'WHERE (t.name LIKE @like OR t.specialization_en LIKE @like OR t.specialization_ar LIKE @like OR t.id = @id)';
    }
    const items = db
      .prepare(
        `SELECT t.*, (SELECT COUNT(*) FROM trainer_slots s WHERE s.trainer_id = t.id) AS slot_count,
                (SELECT u.email FROM users u WHERE u.trainer_id = t.id) AS account_email
         FROM trainers t ${w} ORDER BY t.id`
      )
      .all(params)
      .map(shapeTrainer);
    res.json({ items });
  })
);

router.get(
  '/:id',
  handle((req, res) => {
    const t = shapeTrainer(db.prepare('SELECT * FROM trainers WHERE id = ?').get(Number(req.params.id)));
    if (!t) throw notFound('TRAINER_NOT_FOUND');
    res.json({ trainer: t, slots: slotsFor.all(t.id) });
  })
);

router.post(
  '/',
  handle((req, res) => {
    validate(req.body, schema);
    const b = req.body;
    const stamp = nowStamp();
    const r = db
      .prepare(
        `INSERT INTO trainers (name, specialization_en, specialization_ar, experience_years, show_on_website, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(clean(b.name), clean(b.specialization_en), clean(b.specialization_ar || ''), Number(b.experience_years), b.show_on_website === undefined ? 1 : bool(b.show_on_website) ? 1 : 0, stamp, stamp);
    res.status(201).json({ trainer: shapeTrainer(db.prepare('SELECT * FROM trainers WHERE id = ?').get(r.lastInsertRowid)) });
  })
);

router.put(
  '/:id',
  handle((req, res) => {
    const id = Number(req.params.id);
    if (!db.prepare('SELECT id FROM trainers WHERE id = ?').get(id)) throw notFound('TRAINER_NOT_FOUND');
    validate(req.body, schema);
    const b = req.body;
    db.prepare(
      `UPDATE trainers SET name = ?, specialization_en = ?, specialization_ar = ?, experience_years = ?, show_on_website = ?, updated_at = ? WHERE id = ?`
    ).run(clean(b.name), clean(b.specialization_en), clean(b.specialization_ar || ''), Number(b.experience_years), bool(b.show_on_website) ? 1 : 0, nowStamp(), id);
    res.json({ trainer: shapeTrainer(db.prepare('SELECT * FROM trainers WHERE id = ?').get(id)) });
  })
);

// Weekly schedule slots (D7). The manager edits day/times; availability is set by the trainer.
router.post(
  '/:id/slots',
  handle((req, res) => {
    const id = Number(req.params.id);
    if (!db.prepare('SELECT id FROM trainers WHERE id = ?').get(id)) throw notFound('TRAINER_NOT_FOUND');
    checkSlot(req.body, id);
    const b = req.body;
    db.prepare('INSERT INTO trainer_slots (trainer_id, day_of_week, start_time, end_time, available) VALUES (?, ?, ?, ?, 1)').run(
      id,
      Number(b.day_of_week),
      b.start_time,
      b.end_time
    );
    res.status(201).json({ slots: slotsFor.all(id) });
  })
);

router.put(
  '/:id/slots/:slotId',
  handle((req, res) => {
    const id = Number(req.params.id);
    const slot = db.prepare('SELECT * FROM trainer_slots WHERE id = ? AND trainer_id = ?').get(Number(req.params.slotId), id);
    if (!slot) throw notFound('SLOT_NOT_FOUND');
    checkSlot(req.body, id, slot.id);
    const b = req.body;
    db.prepare('UPDATE trainer_slots SET day_of_week = ?, start_time = ?, end_time = ? WHERE id = ?').run(
      Number(b.day_of_week),
      b.start_time,
      b.end_time,
      slot.id
    );
    res.json({ slots: slotsFor.all(id) });
  })
);

// Removing a time slot is part of editing a weekly schedule (UC-07 "edits ... trainer schedule").
router.delete(
  '/:id/slots/:slotId',
  handle((req, res) => {
    const id = Number(req.params.id);
    const r = db.prepare('DELETE FROM trainer_slots WHERE id = ? AND trainer_id = ?').run(Number(req.params.slotId), id);
    if (!r.changes) throw notFound('SLOT_NOT_FOUND');
    res.json({ slots: slotsFor.all(id) });
  })
);

export default router;
