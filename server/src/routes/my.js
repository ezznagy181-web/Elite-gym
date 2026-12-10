// Trainer: view own schedule (O5) and mark own times as not available (UC-07 2a, D7).
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { handle, notFound } from '../utils/http.js';
import { shapeTrainer } from './trainers.js';

const router = Router();
router.use(requireAuth, requireRole('trainer'));

function trainerIdOf(user) {
  if (!user.trainer_id) throw notFound('NO_TRAINER_PROFILE');
  return user.trainer_id;
}

router.get(
  '/schedule',
  handle((req, res) => {
    const tid = trainerIdOf(req.user);
    const trainer = shapeTrainer(db.prepare('SELECT * FROM trainers WHERE id = ?').get(tid));
    const slots = db.prepare('SELECT * FROM trainer_slots WHERE trainer_id = ? ORDER BY day_of_week, start_time').all(tid);
    res.json({ trainer, slots });
  })
);

router.patch(
  '/slots/:id',
  handle((req, res) => {
    const tid = trainerIdOf(req.user);
    // A trainer may only change availability of his own slots, nothing else.
    const slot = db.prepare('SELECT * FROM trainer_slots WHERE id = ? AND trainer_id = ?').get(Number(req.params.id), tid);
    if (!slot) throw notFound('SLOT_NOT_FOUND');
    const available = req.body?.available ? 1 : 0;
    db.prepare('UPDATE trainer_slots SET available = ? WHERE id = ?').run(available, slot.id);
    res.json({ slot: { ...slot, available } });
  })
);

export default router;
