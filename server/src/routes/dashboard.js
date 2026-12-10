// Role dashboards (UC-01 step 3, D8).
// Manager: totals incl. revenue. Employee: member counts and recent operations, no financial totals.
// Trainer: own schedule (served by /api/my/schedule).
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { handle, memberCode } from '../utils/http.js';
import { today } from '../utils/dates.js';

const router = Router();
router.use(requireAuth, requireRole('employee'));

function recentActivity(includePayments) {
  const parts = [
    `SELECT ms.member_id, m.full_name, CASE ms.type WHEN 'new' THEN 'joined' ELSE 'renewed' END AS action,
            ms.created_at AS at, NULL AS amount
     FROM memberships ms JOIN members m ON m.id = ms.member_id`,
    `SELECT a.member_id, m.full_name, 'check_in' AS action, a.check_in_date || ' ' || a.check_in_time AS at, NULL AS amount
     FROM attendance a JOIN members m ON m.id = a.member_id`,
  ];
  if (includePayments) {
    parts.push(
      `SELECT p.member_id, m.full_name, 'payment' AS action, p.paid_at AS at, p.amount
       FROM payments p JOIN members m ON m.id = p.member_id`
    );
  }
  return db
    .prepare(`SELECT * FROM (${parts.join(' UNION ALL ')}) ORDER BY at DESC LIMIT 8`)
    .all()
    .map((r) => ({ ...r, member_code: memberCode(r.member_id) }));
}

router.get(
  '/',
  handle((req, res) => {
    const t = today();
    const totalMembers = db.prepare('SELECT COUNT(*) AS n FROM members').get().n;
    const activeMembers = db.prepare('SELECT COUNT(*) AS n FROM members WHERE end_date >= ?').get(t).n;
    if (req.user.role === 'manager') {
      return res.json({
        role: 'manager',
        stats: {
          total_members: totalMembers,
          total_trainers: db.prepare('SELECT COUNT(*) AS n FROM trainers').get().n,
          active_members: activeMembers,
          total_revenue: db.prepare('SELECT COALESCE(SUM(amount),0) AS s FROM payments').get().s,
        },
        recent: recentActivity(true),
      });
    }
    res.json({
      role: 'employee',
      stats: {
        total_members: totalMembers,
        active_members: activeMembers,
        expired_members: totalMembers - activeMembers,
      },
      recent: recentActivity(false),
    });
  })
);

export default router;
