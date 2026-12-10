# Abu Homs Gym – Website & Management System

A web application for **Abu Homs Gym**, built from the project documentation (Phases 1–3).
It uses the documented stack: **React (JavaScript)** for the frontend and **Node.js + Express** for the
backend, with **SQLite** as the database. The interface comes in **English and Arabic** (full right-to-left layout), and prices are in **EGP**.

- **Public website** (no login): Home, About Us, Membership Plans, Offers, Trainers, Contact Us (inquiry form).
- **Management system** (staff login): role-based access for the **Gym Manager**, **Front-desk Employee** and **Trainer**.

---

## 1. Requirements

- **Node.js 22.13 or newer** (the current LTS version is recommended): https://nodejs.org
- npm (installed with Node.js)

No database server and no build tools are needed. The backend uses the SQLite engine that is built into
Node.js (`node:sqlite`), so `npm install` doesn't compile anything. The database is a single file
that the backend creates automatically.

## 2. Run the project (development)

Open the project folder in VS Code, open a terminal and run:

```bash
npm install
npm run dev
```

Then open **http://localhost:5173**.

`npm run dev` starts both parts:
- the backend API on http://localhost:4000
- the React app on http://localhost:5173 (it forwards `/api` calls to the backend)

On the **first start**, the database and demo data are created automatically. If you ran an older
version of this project before, its database is replaced automatically with the new format and fresh
demo data.

### Production-style run (single server)

```bash
npm run build
npm start
```

Then open **http://localhost:4000**. The backend serves the built React app.

### Reset the demo data

Stop the server, then run:

```bash
npm run seed
```

This deletes the database and recreates it with fresh demo data.

## 3. Demo accounts

Staff log in with their **email address** and password. The login page lists these demo accounts too;
clicking one fills in the form.

| Role | Email | Password | Opens |
|---|---|---|---|
| Gym Manager | `manager@abuhomsgym.demo` | `AbuHoms#Manager2026` | Dashboard (full access) |
| Front-desk Employee | `employee@abuhomsgym.demo` | `AbuHoms#Desk2026` | Dashboard (members, payments, attendance) |
| Trainer (Tarek Mohamed) | `trainer@abuhomsgym.demo` | `AbuHoms#Coach2026` | My Schedule (own schedule only) |

These accounts are **permanent demo accounts**:
- The seeder creates them every time the demo data is reset (`npm run seed`).
- Each time the server starts, any missing demo account is recreated automatically.
- Changes the Manager makes to an account (edit, deactivate, password change) stay until the next reset,
  so the approved account management keeps working. `npm run seed` restores the original accounts.

The Manager can create more employee and trainer accounts in **Settings › Staff Accounts**.

### Demo content

All data is **fictional demo data** for testing:
- 123 members (the PDF's figure) with about 8 months of registrations, renewals, cash payments and check-ins
- 4 plans: Monthly EGP 250 (from the PDF), Quarterly EGP 700, Semi-Annual EGP 1,350, Annual EGP 2,500
- 5 offers (3 active, 1 ended, 1 upcoming), shown on the website only
- 6 trainers with weekly schedules (one slot marked "not available" by its trainer)
- website inquiries, the gym's story, facilities, services and opening hours

The phone numbers and street address are **demo contact details**, and the website labels them that way.

The **Staff Login** button is at the top of the website. Customers do not have accounts.

---

## 4. What each role can do

| Area | Manager | Front-desk Employee | Trainer |
|---|:-:|:-:|:-:|
| Dashboard (stats incl. revenue) | ✓ | member counts only | – |
| Register new member + cash payment + receipt | ✓ | ✓ | – |
| Renew membership + cash payment + receipt | ✓ | ✓ | – |
| Members list, search, view, edit personal details | ✓ | ✓ | – |
| Record attendance (check-in) | ✓ | ✓ | – |
| Payment records & receipts (view / reprint) | ✓ | ✓ | – |
| Plans & Offers (add / edit, show on website) | ✓ | – | – |
| Trainers & weekly schedules (add / edit) | ✓ | – | – |
| Reports (membership, payment, attendance) | ✓ | – | – |
| Staff accounts (create / edit / deactivate) | ✓ | – | – |
| Customer inquiries (view / mark handled) | ✓ | – | – |
| Own schedule + mark own times not available | – | – | ✓ |
| Change own password | ✓ | ✓ | ✓ |

Permissions are enforced by the **backend on every request**, not only by hiding menu items.

---

## 5. Requirement traceability (PDF → implementation)

| PDF reference | Implementation |
|---|---|
| FR-01, UC-02 View gym information | Public pages: Home, About, Plans, Offers, Trainers (with weekly times). If no offer is active, only regular prices are shown. |
| Business Req. 1.2 – inquiry form | Contact Us form → stored inquiries → Manager: Settings › Inquiries |
| UC-01 Log In | Login page (email + password). Wrong data → error. Deactivated account → refused. Each role opens its own home page. |
| FR-02, UC-03 Register new member | Members › Add Member: customer data → duplicate check (National ID) → plan → system calculates price & dates → cash payment → Member ID |
| UC-03 2a | Customer already registered → "Renew membership instead" |
| FR-02, UC-04 Renew membership | Member page › Renew Membership (also Payments › Add Payment, Dashboard › Add Payment) |
| UC-04 4a | Cancelling the payment step leaves the membership unchanged (nothing is saved before payment) |
| FR-03, UC-05 Record payment (cash) | Amount due shown, amount received entered, payment linked to the membership, printable receipt |
| FR-03 alt / UC-05 2a | Amount less than due → error, membership not activated |
| FR-04, UC-06 Record attendance | Attendance: find member by ID or phone → status check → check-in date & time saved |
| UC-06 2a | Expired → check-in refused with a "Renew" button; after renewal the check-in completes |
| UC-07 Manage plans, offers & trainers | Plans & Offers page, Trainers page (records + weekly schedules). Invalid data → errors |
| UC-07 2a | Trainer: My Schedule › "Mark not available" → shown as "Not available" on the website |
| FR-05, UC-08 Generate reports | Reports: type + period → totals (new members, renewals, income, check-ins) → print. No data → message |
| Info Req. 1 – member record | Name, phone, National ID, start date, end date (+ plan, status) |
| Info Req. 2 – 3-year retention | Payments, attendance, members and inquiries cannot be deleted (blocked by database triggers) |
| NFR 1.1 | Responsive layout for desktop, tablet and mobile |
| NFR 1.2 | React + Node.js (Express), SQLite database (built into Node.js) |
| NFR 2.2 – daily backup | Automatic daily copy of the database in `server/backups/` (latest 30 kept) |
| NFR 3.1 – security | Only logged-in staff see member/payment data; passwords hashed with bcrypt; session in an http-only cookie |
| NFR 3.2 – permissions | Manager full access; Employee members/payments/attendance; Trainer own schedule only |
| NFR 4.1 | Arabic & English (RTL in Arabic), prices in EGP |
| NFR 4.2 | Only documented personal fields are collected; access limited by role |

### Approved implementation decisions (not original PDF requirements)

- **Login with email:** at your request, staff log in with an email address instead of a username (UC-01).
- **Accounts:** the Manager creates, edits and deactivates employee and trainer accounts. Each trainer account is linked to a trainer record. Every user can change their own password (minimum 8 characters).
- **Statuses:** a membership is **Active** until its end date and **Expired** after it. No other statuses.
- **Dates:**
  - The start date is the registration date.
  - The end date is the start date plus the plan duration, minus one day.
  - Renewing an active membership continues from its end date; renewing an expired one starts today.
- **Plans:** name, duration in months, price in EGP. The documented Monthly plan (EGP 250) plus three demo plans.
- **Offers:** title, description, start and end dates. They are shown on the website only and **never change the amount due**.
- **Trainers:** name, specialization and experience only (no salary or age). Trainers have weekly time slots, and trainer records are not deleted.
- **Website visibility:** the "Show on website" switch for trainers and plans keeps their records. A plan that is no longer offered cannot be sold.
- **Check-ins:** one per member per day.
- **Inquiries:** Manager only. They can be viewed and marked as handled, but not deleted.
- **Backups:** the latest 30 daily backups are kept.
- **Not implemented, because the PDF does not include them:**
  - card or online payments
  - check-out or visit duration
  - workout programs
  - CSV import and export
  - customer accounts
  - assigning members to trainers
  - notifications

---

## 6. Project structure

```
abu-homs-gym/
├─ package.json            # npm workspaces: runs client + server together
├─ server/                 # Node.js + Express API
│  ├─ src/
│  │  ├─ index.js          # app setup, routes, auto-seed, serves client/dist
│  │  ├─ db.js             # SQLite (node:sqlite) schema, constraints, no-delete triggers
│  │  ├─ seedData.js       # fictional demo data
│  │  ├─ demoAccounts.js   # the 3 permanent demo login accounts
│  │  ├─ seed.js           # `npm run seed` (reset)
│  │  ├─ backup.js         # daily backups (NFR 2.2)
│  │  ├─ middleware/auth.js# login session + role checks
│  │  ├─ routes/           # auth, public, members, payments, attendance, plans,
│  │  │                    # offers, trainers, my (trainer), reports, dashboard,
│  │  │                    # users (staff accounts), inquiries
│  │  └─ utils/            # dates, validation, errors/IDs
│  ├─ data/                # SQLite database (created automatically)
│  └─ backups/             # daily backups (created automatically)
└─ client/                 # React (Vite) frontend
   └─ src/
      ├─ api/              # API client
      ├─ context/          # Auth, Language (EN/AR + RTL), Toasts
      ├─ i18n/             # en.js, ar.js
      ├─ components/       # common UI, layouts, membership flow, receipt
      ├─ pages/            # public, auth, dashboard, members, attendance, payments,
      │                    # plans-offers, trainers, reports, schedule, settings
      ├─ routes/           # protected routes
      ├─ utils/            # navigation per role, error messages
      └─ styles/           # design system from the UI screenshots
```

## 7. Troubleshooting

- **`Cannot find module 'node:sqlite'` or "No such built-in module"**: your Node.js is too old.
  Check with `node -v` and install Node.js 22.13 or newer.
- **Port already in use**: stop the other program using port 4000 or 5173, or start the backend with
  another port: `PORT=4100 npm start` (for development, also change the proxy target in `client/vite.config.js`).
- **"Cannot reach the server"** in the app: the backend is not running. Use `npm run dev` from the project root.
