// Small helpers for consistent API errors and record codes.

export class ApiError extends Error {
  constructor(status, code, details = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const badRequest = (code, details) => new ApiError(400, code, details);
export const notFound = (code = 'NOT_FOUND') => new ApiError(404, code);
export const conflict = (code, details) => new ApiError(409, code, details);

// Wraps route handlers so thrown errors reach the error middleware.
export const handle = (fn) => (req, res, next) => {
  try {
    const out = fn(req, res, next);
    if (out && typeof out.catch === 'function') out.catch(next);
  } catch (err) {
    next(err);
  }
};

const code = (prefix) => (id) => `${prefix}-${String(id).padStart(4, '0')}`;
export const memberCode = code('MID');
export const paymentCode = code('PID');
export const trainerCode = code('TID');

// Accepts "MID-0012", "mid-12", "12" -> 12
export function parseCode(value, prefix) {
  if (value == null) return null;
  const s = String(value).trim().toUpperCase();
  const m = s.match(new RegExp(`^(?:${prefix}-?)?0*(\\d+)$`));
  return m ? Number(m[1]) : null;
}

export const bool = (v) => v === true || v === 1 || v === '1' || v === 'true';
