// Customer inquiries (I1, D4, C2): Manager only. View and mark as handled; no deletion.
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, managerOnly } from '../middleware/auth.js';
import { handle, notFound } from '../utils/http.js';
import { nowStamp } from '../utils/dates.js';

const router = Router();
router.use(requireAuth, managerOnly);

const SELECT = `SELECT i.*, u.full_name AS handled_by_name FROM inquiries i LEFT JOIN users u ON u.id = i.handled_by`;

router.get(
  '/',
  handle((req, res) => {
    const status = ['new', 'handled'].includes(req.query.status) ? req.query.status : null;
    const items = db
      .prepare(`${SELECT} ${status ? 'WHERE i.status = ?' : ''} ORDER BY i.status = 'handled', i.id DESC`)
      .all(...(status ? [status] : []));
    const newCount = db.prepare(`SELECT COUNT(*) AS n FROM inquiries WHERE status = 'new'`).get().n;
    res.json({ items, new_count: newCount });
  })
);

router.patch(
  '/:id/handled',
  handle((req, res) => {
    const id = Number(req.params.id);
    const inq = db.prepare('SELECT * FROM inquiries WHERE id = ?').get(id);
    if (!inq) throw notFound('INQUIRY_NOT_FOUND');
    if (inq.status !== 'handled') {
      db.prepare(`UPDATE inquiries SET status = 'handled', handled_at = ?, handled_by = ? WHERE id = ?`).run(nowStamp(), req.user.id, id);
    }
    res.json({ inquiry: db.prepare(`${SELECT} WHERE i.id = ?`).get(id) });
  })
);

export default router;
