// Attendance: FR-04, UC-06 (check-in only). One check-in per member per day (C1).
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { handle, badRequest, notFound, conflict, memberCode, parseCode } from '../utils/http.js';
import { today, toTimeStr, isValidDateStr } from '../utils/dates.js';

const router = Router();
router.use(requireAuth, requireRole('employee'));

router.get(
  '/',
  handle((req, res) => {
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 10));
    const where = [];
    const params = {};
    const s = String(req.query.search || '').trim();
    if (s) {
      params.id = parseCode(s, 'MID') ?? -1;
      params.phone = s;
      where.push('(a.member_id = @id OR m.phone = @phone)');
    }
    if (isValidDateStr(req.query.from)) {
      params.from = req.query.from;
      where.push('a.check_in_date >= @from');
    }
    if (isValidDateStr(req.query.to)) {
      params.to = req.query.to;
      where.push('a.check_in_date <= @to');
    }
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const from = 'FROM attendance a JOIN members m ON m.id = a.member_id LEFT JOIN users u ON u.id = a.recorded_by';
    const total = db.prepare(`SELECT COUNT(*) AS n ${from} ${w}`).get(params).n;
    const items = db
      .prepare(
        `SELECT a.*, m.full_name AS member_name, m.phone, u.full_name AS recorded_by_name ${from} ${w}
         ORDER BY a.check_in_date DESC, a.check_in_time DESC LIMIT @limit OFFSET @offset`
      )
      .all({ ...params, limit: pageSize, offset: (page - 1) * pageSize })
      .map((r) => ({ ...r, member_code: memberCode(r.member_id) }));
    res.json({ items, total, page, pageSize });
  })
);

/**
 * UC-06: 1) member found by ID or phone (client resolves via /members/find)
 *        2) system checks membership status
 *        3) system saves check-in date and time
 * 2a: expired -> offer renewal (UC-04), otherwise check-in is refused.
 */
router.post(
  '/check-in',
  handle((req, res) => {
    const memberId = parseCode(req.body?.member_id, 'MID');
    if (!memberId) throw badRequest('MEMBER_REQUIRED');
    const member = db.prepare('SELECT id, full_name, end_date FROM members WHERE id = ?').get(memberId);
    if (!member) throw notFound('MEMBER_NOT_FOUND');
    const t = today();
    if (member.end_date < t) {
      throw conflict('MEMBERSHIP_EXPIRED', {
        member: { id: member.id, code: memberCode(member.id), full_name: member.full_name, end_date: member.end_date },
      });
    }
    const already = db.prepare('SELECT * FROM attendance WHERE member_id = ? AND check_in_date = ?').get(member.id, t);
    if (already) {
      throw conflict('ALREADY_CHECKED_IN', { check_in_time: already.check_in_time, member: { full_name: member.full_name } });
    }
    const time = toTimeStr(new Date());
    const ins = db
      .prepare('INSERT INTO attendance (member_id, check_in_date, check_in_time, recorded_by) VALUES (?, ?, ?, ?)')
      .run(member.id, t, time, req.user.id);
    res.status(201).json({
      attendance: {
        id: Number(ins.lastInsertRowid),
        member_id: member.id,
        member_code: memberCode(member.id),
        member_name: member.full_name,
        check_in_date: t,
        check_in_time: time,
      },
    });
  })
);

export default router;
