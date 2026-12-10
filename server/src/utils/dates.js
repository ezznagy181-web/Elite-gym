// Date helpers. All dates use the server's local time zone (the gym's front-desk machine).

const pad = (n) => String(n).padStart(2, '0');

export function toDateStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function toTimeStr(d) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

export function nowStamp(d = new Date()) {
  return `${toDateStr(d)} ${toTimeStr(d)}`;
}

export function today() {
  return toDateStr(new Date());
}

export function parseDate(str) {
  const [y, m, d] = str.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(str, days) {
  const d = parseDate(str);
  d.setDate(d.getDate() + days);
  return toDateStr(d);
}

// Adds whole months, clamping to the last day of the target month (e.g. Jan 31 + 1 month = Feb 28/29).
export function addMonths(str, months) {
  const d = parseDate(str);
  const day = d.getDate();
  const target = new Date(d.getFullYear(), d.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return toDateStr(target);
}

/**
 * Membership period for a plan (D14, D15):
 * - The end date is the last day the membership is active: start + duration - 1 day.
 * - New member or expired membership: starts today.
 * - Active membership being renewed: starts the day after the current end date.
 */
export function membershipPeriod(durationMonths, currentEndDate = null) {
  const t = today();
  const start = currentEndDate && currentEndDate >= t ? addDays(currentEndDate, 1) : t;
  const end = addDays(addMonths(start, durationMonths), -1);
  return { start_date: start, end_date: end };
}

export function isValidDateStr(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  return toDateStr(parseDate(s)) === s;
}
