// Public website layout (FR-01, UC-02): no login for customers.
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, LogIn, MapPin, Phone, Clock } from 'lucide-react';
import { useLang } from '../../context/LanguageContext.jsx';
import { Logo } from '../common/ui.jsx';
import LanguageSwitcher from '../common/LanguageSwitcher.jsx';

const LINKS = [
  { to: '/', label: 'public.nav.home', end: true },
  { to: '/about', label: 'public.nav.about' },
  { to: '/plans', label: 'public.nav.plans' },
  { to: '/offers', label: 'public.nav.offers' },
  { to: '/trainers', label: 'public.nav.trainers' },
  { to: '/contact', label: 'public.nav.contact' },
];

export default function PublicLayout() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="public-shell">
      <header className={`public-header ${open ? 'open' : ''}`}>
        <div className="container public-header-inner">
          <Link to="/" className="public-logo-link" aria-label={t('public.nav.home')}>
            <Logo compact />
          </Link>
          <nav className="public-nav" aria-label={t('nav.main')}>
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `public-link ${isActive ? 'active' : ''}`}>
                {t(l.label)}
              </NavLink>
            ))}
          </nav>
          <div className="public-header-actions">
            <LanguageSwitcher />
            <Link to="/login" className="btn btn-primary btn-sm">
              <LogIn size={16} className="flip-rtl" />
              {t('public.staffLogin')}
            </Link>
            <button type="button" className="icon-btn public-menu-btn" onClick={() => setOpen((o) => !o)} aria-label={t('nav.openMenu')}>
              {open ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="public-footer">
        <div className="container footer-grid">
          <div>
            <Logo compact className="logo-light" />
            <p className="footer-text">{t('public.footer.about')}</p>
          </div>
          <div>
            <h4>{t('public.footer.links')}</h4>
            <ul className="footer-links">
              {LINKS.map((l) => (
                <li key={l.to}>
                  <Link to={l.to}>{t(l.label)}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>{t('public.footer.visit')}</h4>
            <p className="footer-text footer-icon-line">
              <MapPin size={16} /> {t('public.info.address')}
            </p>
            <p className="footer-text footer-icon-line">
              <Phone size={16} /> <span dir="ltr">{t('public.info.phone')}</span>
            </p>
            <p className="footer-text footer-icon-line">
              <Clock size={16} />
              <span>
                {t('public.info.hoursWeek')}
                <br />
                {t('public.info.hoursFri')}
              </span>
            </p>
            <p className="footer-text footer-note">{t('public.registerAtGym')}</p>
            <p className="footer-demo">{t('public.info.demoNote')}</p>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} Abu Homs Gym</span>
        </div>
      </footer>
    </div>
  );
}
