// UC-01 Log In (staff log in with e-mail and password). Visual layout reuses the supplied account
// screen (logo + illustration left, form right). Customers do not have accounts (UC-02, D10).
import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Info } from 'lucide-react';
import { useAuth, homeFor } from '../../context/AuthContext.jsx';
import { useLang } from '../../context/LanguageContext.jsx';
import { useApiError } from '../../utils/useApiError.js';
import { Logo } from '../../components/common/ui.jsx';
import LanguageSwitcher from '../../components/common/LanguageSwitcher.jsx';
import illustration from '../../assets/login-illustration.png';

// Permanent demo accounts (same as server/src/demoAccounts.js).
const DEMO_ACCOUNTS = [
  { role: 'manager', email: 'manager@abuhomsgym.demo', password: 'AbuHoms#Manager2026' },
  { role: 'employee', email: 'employee@abuhomsgym.demo', password: 'AbuHoms#Desk2026' },
  { role: 'trainer', email: 'trainer@abuhomsgym.demo', password: 'AbuHoms#Coach2026' },
];

export default function Login() {
  const { user, login } = useAuth();
  const { t } = useLang();
  const { message } = useApiError();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError(t('errors.INVALID_CREDENTIALS'));
      return;
    }
    setBusy(true);
    try {
      const u = await login(email.trim(), password);
      const from = location.state?.from;
      navigate(from && from.startsWith('/app') && from !== '/app' ? from : homeFor(u.role), { replace: true });
    } catch (err) {
      setError(message(err)); // UC-01 2a
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-visual">
        <Link to="/" aria-label={t('public.nav.home')}>
          <Logo />
        </Link>
        <img src={illustration} alt="" className="login-illustration" />
      </div>
      <div className="login-panel">
        <div className="login-top">
          <Link to="/" className="back-link">
            <ArrowLeft size={16} className="flip-rtl" /> {t('login.backToWebsite')}
          </Link>
          <LanguageSwitcher />
        </div>
        <form className="login-form" onSubmit={submit} noValidate>
          <Logo className="login-mobile-logo" />
          <h1>{t('login.title')}</h1>
          <p className="login-subtitle">{t('login.subtitle')}</p>
          <label className="login-field">
            <span>{t('login.email')}</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              placeholder="name@example.com"
              autoFocus
              dir="ltr"
            />
          </label>
          <label className="login-field">
            <span>{t('login.password')}</span>
            <span className="password-wrap">
              <input
                type={show ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                dir="ltr"
              />
              <button type="button" className="icon-btn" onClick={() => setShow((s) => !s)} aria-label={t('login.showPassword')}>
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? t('common.loading') : t('login.submit')}
          </button>
          <p className="login-note">{t('login.staffOnly')}</p>

          <section className="demo-accounts" aria-labelledby="demo-title">
            <h2 id="demo-title">
              <Info size={16} /> {t('login.demoTitle')}
            </h2>
            <p>{t('login.demoText')}</p>
            <div className="demo-list">
              {DEMO_ACCOUNTS.map((a) => (
                <button
                  type="button"
                  key={a.email}
                  className="demo-account"
                  onClick={() => {
                    setEmail(a.email);
                    setPassword(a.password);
                    setError('');
                  }}
                  title={t('login.demoUse')}
                >
                  <span className="demo-role">{t(`roles.${a.role}`)}</span>
                  <span className="demo-creds" dir="ltr">
                    <span>{a.email}</span>
                    <span className="mono">{a.password}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="demo-hint">{t('login.demoUse')}</p>
          </section>
        </form>
      </div>
    </div>
  );
}
