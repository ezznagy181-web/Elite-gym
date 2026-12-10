// Field validation (D27, UC-07 3a). Each validator returns an error code or null.
import { badRequest } from './http.js';
import { isValidDateStr } from './dates.js';

const str = (v) => (typeof v === 'string' ? v.trim() : '');

export const rules = {
  required: (v) => (str(String(v ?? '')) ? null : 'REQUIRED'),
  name: (v) => (str(v).length >= 2 && str(v).length <= 100 ? null : 'INVALID_NAME'),
  phone: (v) => (/^01\d{9}$/.test(str(v)) ? null : 'INVALID_PHONE'), // Egyptian mobile, 11 digits
  nationalId: (v) => (/^\d{14}$/.test(str(v)) ? null : 'INVALID_NATIONAL_ID'), // Egyptian national ID, 14 digits
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(str(v)) && str(v).length <= 100 ? null : 'INVALID_EMAIL'),
  password: (v) => (typeof v === 'string' && v.length >= 8 ? null : 'PASSWORD_TOO_SHORT'), // D3
  positiveInt: (v) => (Number.isInteger(Number(v)) && Number(v) > 0 && String(v).trim() !== '' ? null : 'INVALID_NUMBER'),
  nonNegativeInt: (v) => (Number.isInteger(Number(v)) && Number(v) >= 0 && String(v).trim() !== '' ? null : 'INVALID_NUMBER'),
  date: (v) => (isValidDateStr(v) ? null : 'INVALID_DATE'),
  time: (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(str(v)) ? null : 'INVALID_TIME'),
  text: (max) => (v) => (str(v).length >= 1 && str(v).length <= max ? null : 'INVALID_TEXT'),
  optionalText: (max) => (v) => (v == null || str(v).length <= max ? null : 'INVALID_TEXT'),
};

/**
 * validate(body, { field: [rule, ...] }) -> throws 400 VALIDATION_ERROR with per-field codes.
 */
export function validate(body, schema) {
  const fields = {};
  for (const [field, list] of Object.entries(schema)) {
    for (const rule of list) {
      const err = rule(body?.[field]);
      if (err) {
        fields[field] = err;
        break;
      }
    }
  }
  if (Object.keys(fields).length) throw badRequest('VALIDATION_ERROR', { fields });
}

export const clean = (v) => (typeof v === 'string' ? v.trim() : v);
