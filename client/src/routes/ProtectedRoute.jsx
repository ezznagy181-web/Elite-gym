// Protects management pages: login required (NFR 3.1) and role permissions (NFR 3.2).
import { Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext.jsx';
import { useLang } from '../context/LanguageContext.jsx';
import { EmptyState } from '../components/common/ui.jsx';

export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const { t } = useLang();
  const location = useLocation();
  if (loading) return <div className="page-loading">{t('common.loading')}</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

export function RequireRole({ roles, children }) {
  const { user } = useAuth();
  const { t } = useLang();
  if (!roles.includes(user.role)) {
    return (
      <EmptyState icon={ShieldAlert} title={t('errors.FORBIDDEN_TITLE')} text={t('errors.FORBIDDEN')}>
        <Link to={homeFor(user.role)} className="btn btn-primary">
          {t('common.goHome')}
        </Link>
      </EmptyState>
    );
  }
  return children;
}

export function RoleHome() {
  const { user } = useAuth();
  return <Navigate to={homeFor(user.role)} replace />;
}
