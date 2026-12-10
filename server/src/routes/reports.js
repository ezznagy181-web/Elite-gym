// FR-05 / UC-08 Generate Reports (Manager only).
// Report type + period -> totals; displayed and printable; message when no data (UC-08 2a).
// Contents follow the manager interview (Q4): new members, renewals, income, attendance (D28).
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, managerOnly } from '../middleware/auth.js';
import { handle, badRequest, memberCode, paymentCode } from '../utils/http.js';
import { isValidDateStr } from '../utils/dates.js';

const router = Router();
router.use(requireAuth, managerOnly);

function period(req) {
  const { from, to } = req.query;
  if (!isValidDateStr(from) || !isValidDateStr(to)) throw badRequest('INVALID_PERIOD');
  if (to < from) throw badRequest('INVALID_PERIOD');
  return { from, to };
}

router.get(
  '/membership',
  handle((req, res) => {
    const p = period(req);
    const rows = db
      .prepare(
        `SELECT ms.id, ms.member_id, ms.type, ms.start_date, ms.end_date, ms.price, substr(ms.created_at,1,10) AS date,
                m.full_name AS member_name, pl.name_en AS plan_name_en, pl.name_ar AS plan_name_ar
         FROM memberships ms JOIN members m ON m.id = ms.member_id JOIN plans pl ON pl.id = ms.plan_id
         WHERE substr(ms.created_at,1,10) BETWEEN @from AND @to
         ORDER BY ms.created_at, ms.id`
      )
      .all(p)
      .map((r) => ({ ...r, member_code: memberCode(r.member_id) }));
    const totals = {
      new_members: rows.filter((r) => r.type === 'new').length,
      renewals: rows.filter((r) => r.type === 'renewal').length,
    };
    res.json({ ...p, totals, rows, empty: rows.length === 0 });
  })
);

router.get(
  '/payments',
  handle((req, res) => {
    const p = period(req);
    const rows = db
      .prepare(
        `SELECT pay.id, pay.member_id, pay.amount, pay.method, pay.paid_at, ms.type,
                m.full_name AS member_name, pl.name_en AS plan_name_en, pl.name_ar AS plan_name_ar
         FROM payments pay JOIN members m ON m.id = pay.member_id
         JOIN memberships ms ON ms.id = pay.membership_id JOIN plans pl ON pl.id = ms.plan_id
         WHERE substr(pay.paid_at,1,10) BETWEEN @from AND @to
         ORDER BY pay.paid_at, pay.id`
      )
      .all(p)
      .map((r) => ({ ...r, code: paymentCode(r.id), member_code: memberCode(r.member_id) }));
    const totals = {
      total_income: rows.reduce((s, r) => s + r.amount, 0),
      payments_count: rows.length,
    };
    res.json({ ...p, totals, rows, empty: rows.length === 0 });
  })
);

router.get(
  '/attendance',
  handle((req, res) => {
    const p = period(req);
    const byDay = db
      .prepare(
        `SELECT check_in_date AS date, COUNT(*) AS check_ins
         FROM attendance WHERE check_in_date BETWEEN @from AND @to
         GROUP BY check_in_date ORDER BY check_in_date`
      )
      .all(p);
    const totals = {
      total_check_ins: byDay.reduce((s, r) => s + r.check_ins, 0),
      days_with_check_ins: byDay.length,
    };
    res.json({ ...p, totals, rows: byDay, empty: byDay.length === 0 });
  })
);

export default router;
