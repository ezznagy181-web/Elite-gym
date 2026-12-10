// Demo data (D23). All people, phone numbers and national IDs are FICTIONAL and generated.
// From the PDF: Captain Homs (gym manager), Monthly plan at EGP 250, about 123 members.
// Everything else (extra plans, offers, trainers, schedules, inquiries) is realistic demo content.
import { today, addDays, nowStamp, addMonths } from './utils/dates.js';
import { ensureDemoAccounts } from './demoAccounts.js';

// Deterministic pseudo-random generator so the demo data is the same on every machine.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MALE = ['Ahmed', 'Mohamed', 'Mahmoud', 'Omar', 'Youssef', 'Khaled', 'Mostafa', 'Tarek', 'Hassan', 'Ali', 'Karim', 'Amr', 'Hossam', 'Ibrahim', 'Mazen', 'Ziad', 'Sherif', 'Walid', 'Islam', 'Saeed', 'Abdelrahman', 'Hany', 'Bassem', 'Ayman'];
const FEMALE = ['Sara', 'Noor', 'Mariam', 'Aya', 'Nada', 'Salma', 'Habiba', 'Mona', 'Rana', 'Dina', 'Heba', 'Yasmin', 'Farida', 'Laila', 'Reem', 'Shahd', 'Menna'];
const LAST = ['Mahmoud', 'Hassan', 'Ali', 'Abdelrahman', 'Saad', 'Fathy', 'Kamal', 'Nabil', 'Mostafa', 'Gamal', 'Salah', 'Ashraf', 'Fouad', 'Hamdy', 'Ramadan', 'Shehata', 'Zaki', 'Adel', 'Samir', 'Helmy', 'Abdelaziz', 'Sobhy', 'Eid', 'Morsy'];

// Plans: Monthly EGP 250 is documented (PDF 1.3.2); the others are demo plans.
const PLANS = [
  { name_en: 'Monthly', name_ar: 'شهري', months: 1, price: 250 },
  { name_en: 'Quarterly', name_ar: 'ربع سنوي', months: 3, price: 700 },
  { name_en: 'Semi-Annual', name_ar: 'نصف سنوي', months: 6, price: 1350 },
  { name_en: 'Annual', name_ar: 'سنوي', months: 12, price: 2500 },
];

// Trainers (fictional) with weekly schedules within the demo opening hours
// (Sat–Thu 7:00 AM – 11:00 PM, Fri 2:00 PM – 11:00 PM). Days: 0 = Sunday ... 6 = Saturday.
const TRAINERS = [
  { name: 'Tarek Mohamed', en: 'Cardio & Endurance', ar: 'كارديو وتحمّل', years: 5, slots: [[6, '08:00', '12:00'], [0, '08:00', '12:00'], [2, '16:00', '20:00'], [4, '16:00', '20:00']] },
  { name: 'Sara Adel', en: 'Yoga & Flexibility', ar: 'يوجا ومرونة', years: 3, slots: [[0, '09:00', '11:00'], [2, '09:00', '11:00'], [4, '09:00', '11:00'], [5, '17:00', '19:00', 0]] },
  { name: 'Noor Hassan', en: 'Weightlifting', ar: 'رفع أثقال', years: 7, slots: [[6, '17:00', '22:00'], [1, '17:00', '22:00'], [3, '17:00', '22:00']] },
  { name: 'Omar Khaled', en: 'Bodybuilding', ar: 'كمال أجسام', years: 4, slots: [[0, '18:00', '22:00'], [2, '18:00', '22:00'], [4, '18:00', '22:00'], [5, '15:00', '18:00']] },
  { name: 'Mariam Fathy', en: "Women's Fitness", ar: 'لياقة السيدات', years: 6, slots: [[6, '10:00', '13:00'], [1, '10:00', '13:00'], [3, '10:00', '13:00']] },
  { name: 'Karim Saad', en: 'Functional Training', ar: 'تدريب وظيفي', years: 2, slots: [[1, '07:00', '10:00'], [3, '07:00', '10:00'], [6, '19:00', '22:00']] },
];

export function runSeed(db) {
  const rand = rng(20261230);
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const int = (min, max) => min + Math.floor(rand() * (max - min + 1));
  const t = today();
  const stampNow = nowStamp();

  const tx = db.transaction(() => {
    // ---- Trainers + weekly schedules ---------------------------------------------------------
    const insTrainer = db.prepare(
      `INSERT INTO trainers (name, specialization_en, specialization_ar, experience_years, show_on_website, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, ?, ?)`
    );
    const insSlot = db.prepare('INSERT INTO trainer_slots (trainer_id, day_of_week, start_time, end_time, available) VALUES (?, ?, ?, ?, ?)');
    for (const tr of TRAINERS) {
      const id = Number(insTrainer.run(tr.name, tr.en, tr.ar, tr.years, stampNow, stampNow).lastInsertRowid);
      // A slot with a 4th value 0 is one the trainer marked "not available" (UC-07 2a).
      for (const [d, s, e, avail = 1] of tr.slots) insSlot.run(id, d, s, e, avail);
    }

    // ---- Staff accounts: the three permanent demo accounts ----------------------------------
    ensureDemoAccounts(db);
    const managerId = db.prepare("SELECT id FROM users WHERE role = 'manager' ORDER BY id LIMIT 1").get().id;
    const employeeId = db.prepare("SELECT id FROM users WHERE role = 'employee' ORDER BY id LIMIT 1").get().id;

    // ---- Plans -------------------------------------------------------------------------------
    const insPlan = db.prepare(
      `INSERT INTO plans (name_en, name_ar, duration_months, price, show_on_website, created_at, updated_at)
       VALUES (?, ?, ?, ?, 1, ?, ?)`
    );
    const plans = PLANS.map((p) => ({ ...p, id: Number(insPlan.run(p.name_en, p.name_ar, p.months, p.price, stampNow, stampNow).lastInsertRowid) }));

    // ---- Offers (display only; they never change the amount due, D5) ------------------------
    const insOffer = db.prepare(
      `INSERT INTO offers (title_en, title_ar, description_en, description_ar, start_date, end_date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const offers = [
      ['Winter Fitness Check', 'فحص اللياقة الشتوي',
        'Free body-composition and fitness assessment with one of our trainers for every member who registers or renews during the offer period.',
        'تقييم مجاني لتكوين الجسم واللياقة مع أحد مدربينا لكل عضو يسجّل أو يجدّد اشتراكه خلال فترة العرض.', -7, 24],
      ['Bring a Friend', 'هات صاحبك',
        'Invite a friend to join the gym. When your friend registers at the front desk, you receive a free gym towel and shaker bottle.',
        'ادعُ صديقًا للانضمام إلى الجيم. عند تسجيل صديقك في مكتب الاستقبال تحصل على فوطة جيم وزجاجة شيكر مجانًا.', -20, 40],
      ['Annual Members Locker', 'خزانة مجانية للمشتركين السنويين',
        'Members on the Annual plan get a free personal locker for the whole membership year.',
        'يحصل المشتركون في الخطة السنوية على خزانة شخصية مجانية طوال مدة الاشتراك.', -30, 60],
      ['Back-to-School Energy', 'طاقة العودة للمدارس',
        'Free nutrition guidance session for students who registered in September.',
        'جلسة إرشاد غذائي مجانية للطلاب المسجلين في شهر سبتمبر.', -95, -65],
      ['Ramadan Evening Sessions', 'جلسات رمضان المسائية',
        'Extra evening training sessions with our trainers after Iftar during Ramadan.',
        'جلسات تدريب مسائية إضافية مع مدربينا بعد الإفطار خلال شهر رمضان.', 62, 92],
    ];
    for (const [ten, tar, den, dar, s, e] of offers) insOffer.run(ten, tar, den, dar, addDays(t, s), addDays(t, e), stampNow, stampNow);

    // ---- Members, memberships, payments, attendance -----------------------------------------
    const insMember = db.prepare(
      `INSERT INTO members (full_name, phone, national_id, plan_id, start_date, end_date, created_at, updated_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const updMember = db.prepare('UPDATE members SET plan_id = ?, start_date = ?, end_date = ?, updated_at = ? WHERE id = ?');
    const insMs = db.prepare(
      `INSERT INTO memberships (member_id, plan_id, type, start_date, end_date, price, created_at, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );
    const insPay = db.prepare(
      `INSERT INTO payments (member_id, membership_id, amount, method, paid_at, recorded_by) VALUES (?, ?, ?, 'cash', ?, ?)`
    );
    const insAtt = db.prepare('INSERT OR IGNORE INTO attendance (member_id, check_in_date, check_in_time, recorded_by) VALUES (?, ?, ?, ?)');

    const now = new Date();
    const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:00`;
    const time = (minH, maxH) => `${String(int(minH, maxH)).padStart(2, '0')}:${String(int(0, 59)).padStart(2, '0')}:${String(int(0, 59)).padStart(2, '0')}`;
    // Check-in time within the demo opening hours (Friday opens at 2 PM).
    const visitTime = (dateStr) => {
      const [y, m, d] = dateStr.split('-').map(Number);
      return new Date(y, m - 1, d).getDay() === 5 ? time(14, 22) : time(7, 22);
    };
    const staff = () => (rand() < 0.85 ? employeeId : managerId);
    const choosePlan = () => {
      const r = rand();
      return r < 0.6 ? plans[0] : r < 0.85 ? plans[1] : r < 0.96 ? plans[2] : plans[3];
    };
    const periodFrom = (start, plan) => ({ start_date: start, end_date: addDays(addMonths(start, plan.months), -1) });
    const usedNid = new Set();
    const usedPhone = new Set();

    // Join dates within the last ~8 months (a few today/yesterday); IDs follow join order.
    const joinOffsets = Array.from({ length: 123 }, (_, i) => (i < 3 ? int(0, 1) : int(2, 240))).sort((a, b) => b - a);

    for (let i = 0; i < 123; i++) {
      const female = rand() < 0.35;
      const name = `${female ? pick(FEMALE) : pick(MALE)} ${pick(LAST)}`;
      let phone;
      do phone = `01${pick(['0', '1', '2', '5'])}${String(int(0, 99999999)).padStart(8, '0')}`;
      while (usedPhone.has(phone));
      usedPhone.add(phone);
      let nid;
      do {
        // 14 digits: century + birth date (yymmdd) + governorate 18 (Beheira) + 4-digit serial + check digit
        nid = `2${int(70, 99)}${String(int(1, 12)).padStart(2, '0')}${String(int(1, 28)).padStart(2, '0')}18${String(int(0, 9999)).padStart(4, '0')}${int(1, 9)}`;
      } while (usedNid.has(nid));
      usedNid.add(nid);

      let plan = choosePlan();
      const start = addDays(t, -joinOffsets[i]);
      let period = periodFrom(start, plan);
      const joinStamp = `${start} ${start === t ? nowTime : time(8, 21)}`;
      const by = staff();
      const memberId = Number(insMember.run(name, phone, nid, plan.id, period.start_date, period.end_date, joinStamp, joinStamp, by).lastInsertRowid);
      const msId = Number(insMs.run(memberId, plan.id, 'new', period.start_date, period.end_date, plan.price, joinStamp, by).lastInsertRowid);
      insPay.run(memberId, msId, plan.price, joinStamp, by);

      const periods = [period];
      let continuousStart = period.start_date;
      const loyalty = 0.72 + rand() * 0.28;
      for (;;) {
        const end = period.end_date;
        if (end >= t) break; // currently active
        const nextPlan = rand() < 0.8 ? plan : choosePlan();
        const r = rand();
        if (r < loyalty * 0.93) {
          // Renewed on time (a few days before the end date) -> continuous
          const payDay = addDays(end, -int(0, 3));
          if (payDay > t) break;
          const p = periodFrom(addDays(end, 1), nextPlan);
          const stamp = `${payDay} ${time(8, 21)}`;
          const b = staff();
          const id = Number(insMs.run(memberId, nextPlan.id, 'renewal', p.start_date, p.end_date, nextPlan.price, stamp, b).lastInsertRowid);
          insPay.run(memberId, id, nextPlan.price, stamp, b);
          period = p;
          plan = nextPlan;
        } else if (r < loyalty * 0.93 + 0.05) {
          // Renewed after expiry -> starts again on the renewal day
          const renewDay = addDays(end, int(3, 20));
          if (renewDay > t) break;
          const p = periodFrom(renewDay, nextPlan);
          const stamp = `${renewDay} ${renewDay === t ? nowTime : time(8, 21)}`;
          const b = staff();
          const id = Number(insMs.run(memberId, nextPlan.id, 'renewal', p.start_date, p.end_date, nextPlan.price, stamp, b).lastInsertRowid);
          insPay.run(memberId, id, nextPlan.price, stamp, b);
          period = p;
          plan = nextPlan;
          continuousStart = p.start_date;
        } else {
          break; // stopped renewing -> stays Expired
        }
        periods.push(period);
      }
      updMember.run(plan.id, continuousStart, period.end_date, `${t} 00:00:00`, memberId);

      // Attendance only on active days, at most one check-in per day (C1); none in the future.
      const freq = 0.15 + rand() * 0.4;
      for (const p of periods) {
        for (let d = p.start_date; d <= p.end_date && d <= t; d = addDays(d, 1)) {
          if (rand() >= freq) continue;
          const tm = visitTime(d);
          if (d === t && tm > nowTime) continue;
          insAtt.run(memberId, d, tm, staff());
        }
      }
    }

    // ---- Inquiries from the website contact form (fictional) --------------------------------
    const insInq = db.prepare('INSERT INTO inquiries (name, phone, message, status, created_at, handled_at, handled_by) VALUES (?, ?, ?, ?, ?, ?, ?)');
    const inquiries = [
      ['Hany Lotfy', '01098765432', 'What are the opening hours on Fridays?', 'new', -1, '19:42:10'],
      ['Rania Fawzy', '01234567890', 'هل توجد مدربات للسيدات؟ وما هي المواعيد؟', 'new', 0, '10:05:33'],
      ['Ahmed Zakaria', '01556677889', 'Can I pay for the Annual plan in cash at the front desk?', 'new', 0, '12:31:47'],
      ['Mahmoud Saber', '01112223334', 'Is there a parking area at the youth center?', 'handled', -6, '13:20:00'],
      ['Nourhan Adel', '01023344556', 'أريد معرفة أسعار الاشتراك الربع سنوي.', 'handled', -9, '18:02:15'],
      ['Khaled Morsy', '01287654321', 'Do you have weightlifting coaching for beginners?', 'handled', -14, '20:47:09'],
    ];
    for (const [n, ph, msg, st, off, tm] of inquiries) {
      const created = `${addDays(t, off)} ${tm}`;
      const handled = st === 'handled' ? `${addDays(t, off + 1)} 17:30:00` : null;
      insInq.run(n, ph, msg, st, created, handled, st === 'handled' ? managerId : null);
    }
  });

  tx();
  return {
    members: db.prepare('SELECT COUNT(*) AS n FROM members').get().n,
    payments: db.prepare('SELECT COUNT(*) AS n FROM payments').get().n,
    attendance: db.prepare('SELECT COUNT(*) AS n FROM attendance').get().n,
  };
}
