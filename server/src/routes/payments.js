// Payment records and receipts (FR-03, UC-05; P4). Payments are created only through
// registration or renewal (D19), so this router is read-only.
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { handle, notFound, memberCode, paymentCode, parseCode } from '../utils/http.js';
import { isValidDateStr } from '../utils/dates.js';

const router = Router();
router.use(requireAuth, requireRole('employee'));

const SELECT = `
  SELECT pay.id, pay.member_id, pay.membership_id, pay.amount, pay.method, pay.paid_at,
         m.full_name AS member_name, ms.start_date, ms.end_date, ms.type,
         p.name_en AS plan_name_en, p.name_ar AS plan_name_ar, u.full_name AS recorded_by_name
  FROM payments pay
  JOIN members m ON m.id = pay.member_id
  JOIN memberships ms ON ms.id = pay.membership_id
  JOIN plans p ON p.id = ms.plan_id
  LEFT JOIN users u ON u.id = pay.recorded_by`;

const shape = (r) => r && { ...r, code: paymentCode(r.id), member_code: memberCode(r.member_id) };

router.get(
  '/',
  handle((req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 10));
    const where = [];
    const params = {};
    const s = String(req.query.search || '').trim();
    if (s) {
      params.like = `%${s}%`;
      params.pid = parseCode(s, 'PID') ?? -1;
      params.mid = parseCode(s, 'MID') ?? -1;
      // A bare number could be either a payment or a member ID.
      const prefixed = /^(PID|MID)/i.test(s);
      where.push(
        prefixed
          ? (/^PID/i.test(s) ? '(pay.id = @pid)' : '(pay.member_id = @mid)')
          : '(m.full_name LIKE @like OR pay.id = @pid OR pay.member_id = @mid)'
      );
    }
    if (isValidDateStr(req.query.from)) {
      params.from = req.query.from;
      where.push('substr(pay.paid_at, 1, 10) >= @from');
    }
    if (isValidDateStr(req.query.to)) {
      params.to = req.query.to;
      where.push('substr(pay.paid_at, 1, 10) <= @to');
    }
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = db
      .prepare(`SELECT COUNT(*) AS n FROM payments pay JOIN members m ON m.id = pay.member_id ${w}`)
      .get(params).n;
    const items = db
      .prepare(`${SELECT} ${w} ORDER BY pay.id DESC LIMIT @limit OFFSET @offset`)
      .all({ ...params, limit: pageSize, offset: (page - 1) * pageSize })
      .map(shape);
    res.json({ items, total, page, pageSize });
  })
);

// Receipt data (view / reprint).
router.get(
  '/:id',
  handle((req, res) => {
    const row = shape(db.prepare(`${SELECT} WHERE pay.id = ?`).get(Number(req.params.id)));
    if (!row) throw notFound('PAYMENT_NOT_FOUND');
    res.json({ payment: row });
  })
);

export default router;
