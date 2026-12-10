// Sidebar items per role (NFR 3.2, D12). The sidebar shows only what each role may access,
// and the same role lists protect the routes.
import { LayoutGrid, Users, Dumbbell, ListChecks, Banknote, Tags, PieChart, CalendarDays } from 'lucide-react';

export const ROLES = {
  manager: ['manager'],
  staff: ['manager', 'employee'], // members, payments, attendance (NFR 3.2)
  trainer: ['trainer'],
  all: ['manager', 'employee', 'trainer'],
};

export const NAV_ITEMS = [
  { to: '/app/dashboard', label: 'nav.dashboard', icon: LayoutGrid, roles: ROLES.staff },
  { to: '/app/schedule', label: 'nav.mySchedule', icon: CalendarDays, roles: ROLES.trainer },
  { to: '/app/members', label: 'nav.members', icon: Users, roles: ROLES.staff },
  { to: '/app/trainers', label: 'nav.trainers', icon: Dumbbell, roles: ROLES.manager },
  { to: '/app/attendance', label: 'nav.attendance', icon: ListChecks, roles: ROLES.staff },
  { to: '/app/payments', label: 'nav.payments', icon: Banknote, roles: ROLES.staff },
  { to: '/app/plans-offers', label: 'nav.plansOffers', icon: Tags, roles: ROLES.manager },
  { to: '/app/reports', label: 'nav.reports', icon: PieChart, roles: ROLES.manager },
];
