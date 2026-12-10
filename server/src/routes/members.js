// Members & memberships: FR-02, FR-03, UC-03, UC-04, UC-05.
// Access: Front-desk Employee and Manager (NFR 3.2).
import { Router } from 'express';
import { db } from '../db.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { handle, badRequest, notFound, conflict, memberCode, paymentCode, parseCode } from '../utils/http.js';
import { validate, rules, clean } from '../utils/validation.js';
import { today, nowStamp, membershipPeriod } from '../utils/dates.js';

const router = Router();
router.use(requireAuth, requireRole('employee'));

// Status (D16): Active until the end date (inclusive), Expired after it.
export const STATUS_SQL = `CASE WHEN m.end_date >= @today THEN 'active' ELSE 'expired' END`;

const MEMBER_SELECT = `
  SELECT m.id, m.full_name, m.phone, m.national_id, m.plan_id, m.start_date, m.end_date,
         m.created_at, p.name_en AS plan_name_en, p.name_ar AS plan_name_ar,
         ${STATUS_SQL} AS status
  FROM members m JOIN plans p ON p.id = m.plan_id`;

export const shapeMember = (r) => (r ? { ...r, code: memberCode(r.id) } : r);

function getMember(id) {
  return shapeMember(db.prepare(`${MEMBER_SELECT} WHERE m.id = @id`).get({ id, today: today() }));
}

function getSellablePlan(planId) {
  const plan = db.prepare('SELECT * FROM plans WHERE id = ?').get(Number(planId));
  if (!plan) throw badRequest('PLAN_NOT_FOUND');
  // C3: plans that are no longer offered (hidden from the website) cannot be sold.
  if (!plan.show_on_website) throw badRequest('PLAN_NOT_OFFERED');
  return plan;
}

// GET /api/members?search=&status=&page=&pageSize=
router.get(
  '/',
  handle((req, res) => {
    const { search = '', status = '' } = req.query;
    const page = Math.max(1, Number(req.query.page) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 10));
    const where = [];
    const params = { today: today() };
    const s = String(search).trim();
    if (s) {
      const id = parseCode(s, 'MID');
      params.like = `%${s}%`;
      params.id = id ?? -1;
      where.push('(m.full_name LIKE @like OR m.phone LIKE @like OR m.national_id LIKE @like OR m.id = @id)');
    }
    if (status === 'active') where.push('m.end_date >= @today');
    if (status === 'expired') where.push('m.end_date < @today');
    const w = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const total = db.prepare(`SELECT COUNT(*) AS n FROM members m ${w}`).get(params).n;
    const items = db
      .prepare(`${MEMBER_SELECT} ${w} ORDER BY m.id DESC LIMIT @limit OFFSET @offset`)
      .all({ ...params, limit: pageSize, offset: (page - 1) * pageSize })
      .map(shapeMember);
    res.json({ items, total, page, pageSize });
  })
);

// UC-03 step 2: check the customer is not already registered (D13: by National ID).
router.get(
  '/lookup',
  handle((req, res) => {
    const nid = String(req.query.national_id || '').trim();
    const row = db.prepare('SELECT id FROM members WHERE national_id = ?').get(nid);
    res.json({ exists: !!row, member: row ? getMember(row.id) : null });
  })
);

// UC-06 step 1 / UC-04 step 1: find a member by ID or phone.
router.get(
  '/find',
  handle((req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q) return res.json({ items: [] });
    const id = parseCode(q, 'MID');
    const params = { today: today(), id: id ?? -1, phone: q };
    const items = db
      .prepare(`${MEMBER_SELECT} WHERE m.id = @id OR m.phone = @phone ORDER BY m.id LIMIT 20`)
      .all(params)
      .map(shapeMember);
    res.json({ items });
  })
);

// FR-02 step 2: the system calculates price and dates.
router.post(
  '/quote',
  handle((req, res) => {
    validate(req.body, { plan_id: [rules.positiveInt] });
    const plan = getSellablePlan(req.body.plan_id);
    let currentEnd = null;
    if (req.body.member_id) {
      const m = db.prepare('SELECT end_date FROM members WHERE id = ?').get(Number(req.body.member_id));
      if (!m) throw notFound('MEMBER_NOT_FOUND');
      currentEnd = m.end_date;
    }
    res.json({ plan, amount_due: plan.price, ...membershipPeriod(plan.duration_months, currentEnd) });
  })
);

const memberFields = {
  full_name: [rules.required, rules.name],
  phone: [rules.required, rules.phone],
  national_id: [rules.required, rules.nationalId],
};

/**
 * Shared payment step (UC-05): amount due is the plan price; if the amount received is
 * less than due, nothing is saved and the membership is not activated (FR-03 alt, D17).
 */
function checkAmount(amountReceived, amountDue) {
  const n = Number(amountReceived);
  if (!Number.isFinite(n) || String(amountReceived).trim() === '' || n < 0) {
    throw badRequest('VALIDATION_ERROR', { fields: { amount_received: 'INVALID_NUMBER' } });
  }
  if (n < amountDue) throw badRequest('AMOUNT_LESS_THAN_DUE', { amount_due: amountDue });
}

function createMembershipWithPayment({ memberId, plan, type, period, userId }) {
  const stamp = nowStamp();
  const ms = db
    .prepare(
      `INSERT INTO memberships (member_id, plan_id, type, start_date, end_date, price, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(memberId, plan.id, type, period.start_date, period.end_date, plan.price, stamp, userId);
  const pay = db
    .prepare(
      `INSERT INTO payments (member_id, membership_id, amount, method, paid_at, recorded_by)
       VALUES (?, ?, ?, 'cash', ?, ?)`
    )
    .run(memberId, ms.lastInsertRowid, plan.price, stamp, userId);
  return Number(pay.lastInsertRowid);
}

// UC-03 Register New Member (includes UC-05 Record Payment).
router.post(
  '/register',
  handle((req, res) => {
    validate(req.body, { ...memberFields, plan_id: [rules.positiveInt] });
    const full_name = clean(req.body.full_name);
    const phone = clean(req.body.phone);
    const national_id = clean(req.body.national_id);
    // UC-03 2a: already registered -> renew instead.
    const existing = db.prepare('SELECT id FROM members WHERE national_id = ?').get(national_id);
    if (existing) throw conflict('ALREADY_REGISTERED', { member: getMember(existing.id) });

    const plan = getSellablePlan(req.body.plan_id);
    checkAmount(req.body.amount_received, plan.price);
    const period = membershipPeriod(plan.duration_months);

    const result = db.transaction(() => {
      const stamp = nowStamp();
      const ins = db
        .prepare(
          `INSERT INTO members (full_name, phone, national_id, plan_id, start_date, end_date, created_at, updated_at, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(full_name, phone, national_id, plan.id, period.start_date, period.end_date, stamp, stamp, req.user.id);
      const memberId = Number(ins.lastInsertRowid);
      const paymentId = createMembershipWithPayment({ memberId, plan, type: 'new', period, userId: req.user.id });
      return { memberId, paymentId };
    })();

    res.status(201).json({
      member: getMember(result.memberId),
      payment_id: result.paymentId,
      payment_code: paymentCode(result.paymentId),
    });
  })
);

// UC-04 Renew Membership (includes UC-05 Record Payment).
router.post(
  '/:id/renew',
  handle((req, res) => {
    const member = db.prepare('SELECT * FROM members WHERE id = ?').get(Number(req.params.id));
    if (!member) throw notFound('MEMBER_NOT_FOUND');
    validate(req.body, { plan_id: [rules.positiveInt] });
    const plan = getSellablePlan(req.body.plan_id);
    checkAmount(req.body.amount_received, plan.price);
    const period = membershipPeriod(plan.duration_months, member.end_date);

    const paymentId = db.transaction(() => {
      // Keep the original start date while the membership is continuous; restart it after expiry.
      const startDate = member.end_date >= today() ? member.start_date : period.start_date;
      db.prepare('UPDATE members SET plan_id = ?, start_date = ?, end_date = ?, updated_at = ? WHERE id = ?').run(
        plan.id,
        startDate,
        period.end_date,
        nowStamp(),
        member.id
      );
      return createMembershipWithPayment({ memberId: member.id, plan, type: 'renewal', period, userId: req.user.id });
    })();

    res.status(201).json({ member: getMember(member.id), payment_id: paymentId, payment_code: paymentCode(paymentId) });
  })
);

// Member details with membership, payment and attendance history.
router.get(
  '/:id',
  handle((req, res) => {
    const member = getMember(Number(req.params.id));
    if (!member) throw notFound('MEMBER_NOT_FOUND');
    const memberships = db
      .prepare(
        `SELECT ms.*, p.name_en AS plan_name_en, p.name_ar AS plan_name_ar, pay.id AS payment_id
         FROM memberships ms JOIN plans p ON p.id = ms.plan_id
         LEFT JOIN payments pay ON pay.membership_id = ms.id
         WHERE ms.member_id = ? ORDER BY ms.id DESC`
      )
      .all(member.id)
      .map((r) => ({ ...r, payment_code: r.payment_id ? paymentCode(r.payment_id) : null }));
    const attendance = db
      .prepare('SELECT * FROM attendance WHERE member_id = ? ORDER BY check_in_date DESC, check_in_time DESC LIMIT 30')
      .all(member.id);
    const visits = db.prepare('SELECT COUNT(*) AS n FROM attendance WHERE member_id = ?').get(member.id).n;
    res.json({ member, memberships, attendance, total_visits: visits });
  })
);

// Edit personal details (M6, D20). Dates change only through registration/renewal.
router.put(
  '/:id',
  handle((req, res) => {
    const id = Number(req.params.id);
    const member = db.prepare('SELECT id FROM members WHERE id = ?').get(id);
    if (!member) throw notFound('MEMBER_NOT_FOUND');
    validate(req.body, memberFields);
    const nid = clean(req.body.national_id);
    const dup = db.prepare('SELECT id FROM members WHERE national_id = ? AND id <> ?').get(nid, id);
    if (dup) throw conflict('NATIONAL_ID_EXISTS', { member: getMember(dup.id) });
    db.prepare('UPDATE members SET full_name = ?, phone = ?, national_id = ?, updated_at = ? WHERE id = ?').run(
      clean(req.body.full_name),
      clean(req.body.phone),
      nid,
      nowStamp(),
      id
    );
    res.json({ member: getMember(id) });
  })
);

export default router;
