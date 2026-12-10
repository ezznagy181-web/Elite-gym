// Abu Homs Gym - Express app (used by index.js locally and by api/index.js on Vercel).
import express from 'express';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, isEmpty } from './db.js';
import { runSeed } from './seedData.js';
import { ensureDemoAccounts } from './demoAccounts.js';
import { ApiError } from './utils/http.js';

import authRoutes from './routes/auth.js';
import publicRoutes from './routes/public.js';
import memberRoutes from './routes/members.js';
import paymentRoutes from './routes/payments.js';
import attendanceRoutes from './routes/attendance.js';
import planRoutes from './routes/plans.js';
import offerRoutes from './routes/offers.js';
import trainerRoutes from './routes/trainers.js';
import myRoutes from './routes/my.js';
import reportRoutes from './routes/reports.js';
import dashboardRoutes from './routes/dashboard.js';
import userRoutes from './routes/users.js';
import inquiryRoutes from './routes/inquiries.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// First run: create demo data automatically so the system can be tested immediately.
if (isEmpty()) {
  const c = runSeed(db);
  console.log(`[seed] Demo data created: ${c.members} members, ${c.payments} payments, ${c.attendance} check-ins.`);
}
// The three permanent demo accounts are always available (recreated if missing).
const restored = ensureDemoAccounts(db);
if (restored.length) console.log(`[demo] Demo account(s) restored: ${restored.join(', ')}`);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/plans', planRoutes);
app.use('/api/offers', offerRoutes);
app.use('/api/trainers', trainerRoutes);
app.use('/api/my', myRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);
app.use('/api/inquiries', inquiryRoutes);
app.use('/api', (_req, _res, next) => next(new ApiError(404, 'NOT_FOUND')));

// Production: serve the built React app (npm run build && npm start).
const dist = path.resolve(__dirname, '..', '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (_req, res) => res.sendFile(path.join(dist, 'index.html')));
}

// Error handler: every error is returned as { error: CODE, ...details }.
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  if (err instanceof ApiError) return res.status(err.status).json({ error: err.code, ...err.details });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'INVALID_JSON' });
  if (err?.code === 'ERR_SQLITE_ERROR' && /UNIQUE constraint/.test(err.message)) {
    return res.status(409).json({ error: 'DUPLICATE' });
  }
  console.error(err);
  res.status(500).json({ error: 'SERVER_ERROR' });
});

export default app;
