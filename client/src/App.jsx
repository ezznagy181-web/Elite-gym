// Routing: public website (no login) + protected management system with role-based routes.
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { useLang } from './context/LanguageContext.jsx';
import { RequireAuth, RequireRole, RoleHome } from './routes/ProtectedRoute.jsx';
import { ROLES } from './utils/navigation.js';
import { EmptyState } from './components/common/ui.jsx';
import PublicLayout from './components/layout/PublicLayout.jsx';
import DashboardLayout from './components/layout/DashboardLayout.jsx';
import Home from './pages/public/Home.jsx';
import { About, Plans, Offers, Trainers as PublicTrainers, Contact } from './pages/public/PublicPages.jsx';
import Login from './pages/auth/Login.jsx';
import Dashboard from './pages/dashboard/Dashboard.jsx';
import Members from './pages/members/Members.jsx';
import MemberDetails from './pages/members/MemberDetails.jsx';
import Attendance from './pages/attendance/Attendance.jsx';
import Payments from './pages/payments/Payments.jsx';
import PlansOffers from './pages/plans-offers/PlansOffers.jsx';
import Trainers from './pages/trainers/Trainers.jsx';
import Reports from './pages/reports/Reports.jsx';
import MySchedule from './pages/schedule/MySchedule.jsx';
import Settings from './pages/settings/Settings.jsx';

function NotFound() {
  const { t } = useLang();
  return (
    <div className="page-center">
      <EmptyState title="404" text={t('errors.PAGE_NOT_FOUND')}>
        <Link to="/" className="btn btn-primary">{t('common.goHome')}</Link>
      </EmptyState>
    </div>
  );
}

const guard = (roles, el) => <RequireRole roles={roles}>{el}</RequireRole>;

export default function App() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="plans" element={<Plans />} />
        <Route path="offers" element={<Offers />} />
        <Route path="trainers" element={<PublicTrainers />} />
        <Route path="contact" element={<Contact />} />
      </Route>
      <Route path="login" element={<Login />} />
      <Route
        path="app"
        element={
          <RequireAuth>
            <DashboardLayout />
          </RequireAuth>
        }
      >
        <Route index element={<RoleHome />} />
        <Route path="dashboard" element={guard(ROLES.staff, <Dashboard />)} />
        <Route path="members" element={guard(ROLES.staff, <Members />)} />
        <Route path="members/:id" element={guard(ROLES.staff, <MemberDetails />)} />
        <Route path="attendance" element={guard(ROLES.staff, <Attendance />)} />
        <Route path="payments" element={guard(ROLES.staff, <Payments />)} />
        <Route path="trainers" element={guard(ROLES.manager, <Trainers />)} />
        <Route path="plans-offers" element={guard(ROLES.manager, <PlansOffers />)} />
        <Route path="reports" element={guard(ROLES.manager, <Reports />)} />
        <Route path="schedule" element={guard(ROLES.trainer, <MySchedule />)} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/app" replace />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
