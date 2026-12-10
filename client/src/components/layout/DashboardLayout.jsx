// Management system layout: sidebar (left, or right in Arabic) + top bar, per the screenshots.
import { useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Settings, LogOut, Menu, ChevronDown, KeyRound, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLang } from '../../context/LanguageContext.jsx';
import { NAV_ITEMS, ROLES } from '../../utils/navigation.js';
import { Logo, SearchInput, Avatar } from '../common/ui.jsx';
import LanguageSwitcher from '../common/LanguageSwitcher.jsx';

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [search, setSearch] = useState('');
  const profileRef = useRef(null);

  useEffect(() => setMenuOpen(false), [location.pathname]);
  useEffect(() => {
    const close = (e) => profileRef.current && !profileRef.current.contains(e.target) && setProfileOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const items = NAV_ITEMS.filter((i) => i.roles.includes(user.role));
  const canSearchMembers = ROLES.staff.includes(user.role);

  const doLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className={`app-shell ${menuOpen ? 'menu-open' : ''}`}>
      <aside className="sidebar" aria-label={t('nav.main')}>
        <div className="sidebar-top">
          <Logo />
          <button type="button" className="icon-btn sidebar-close" onClick={() => setMenuOpen(false)} aria-label={t('common.close')}>
            <X size={20} />
          </button>
        </div>
        <nav className="sidebar-nav">
          {items.map((item) => (
            <NavLink key={item.to} to={item.to} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <item.icon size={19} />
              <span>{t(item.label)}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <NavLink to="/app/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
            <Settings size={19} />
            <span>{t('nav.settings')}</span>
          </NavLink>
          <button type="button" className="nav-item" onClick={doLogout}>
            <LogOut size={19} className="flip-rtl" />
            <span>{t('nav.logout')}</span>
          </button>
        </div>
      </aside>
      <div className="sidebar-overlay" onClick={() => setMenuOpen(false)} />

      <div className="main-area">
        <header className="topbar">
          <button type="button" className="icon-btn menu-btn" onClick={() => setMenuOpen(true)} aria-label={t('nav.openMenu')}>
            <Menu size={22} />
          </button>
          {canSearchMembers ? (
            <SearchInput
              className="topbar-search"
              value={search}
              onChange={setSearch}
              placeholder={t('topbar.searchMembers')}
              onSubmit={(q) => {
                navigate(`/app/members?search=${encodeURIComponent(q.trim())}`);
                setSearch('');
              }}
            />
          ) : (
            <div className="topbar-search-spacer" />
          )}
          <div className="topbar-right">
            <LanguageSwitcher />
            <div className="profile" ref={profileRef}>
              <button type="button" className="profile-btn" onClick={() => setProfileOpen((o) => !o)} aria-expanded={profileOpen}>
                <Avatar name={user.full_name} size={40} />
                <span className="profile-text">
                  <span className="profile-name">{user.full_name}</span>
                  <span className="profile-role">{t(`roles.${user.role}`)}</span>
                </span>
                <ChevronDown size={16} className="profile-chevron" />
              </button>
              {profileOpen && (
                <div className="dropdown dropdown-end">
                  <div className="dropdown-head">
                    <strong>{user.full_name}</strong>
                    <span className="muted" dir="ltr">{user.email}</span>
                  </div>
                  <button type="button" className="dropdown-item" onClick={() => { setProfileOpen(false); navigate('/app/settings'); }}>
                    <span className="dropdown-icon"><KeyRound size={16} /> {t('settings.changePassword')}</span>
                  </button>
                  <button type="button" className="dropdown-item" onClick={doLogout}>
                    <span className="dropdown-icon"><LogOut size={16} className="flip-rtl" /> {t('nav.logout')}</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
