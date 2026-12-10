// Small reusable UI pieces following the screenshots' design language.
import { useEffect, useRef, useState } from 'react';
import { Search, SlidersHorizontal, Check } from 'lucide-react';
import { useLang } from '../../context/LanguageContext.jsx';
import emblem from '../../assets/emblem.png';

export function Logo({ compact = false, className = '' }) {
  return (
    <div className={`logo ${compact ? 'logo-compact' : ''} ${className}`}>
      <img src={emblem} alt="" />
      <div className="logo-text" aria-label="Abu Homs Gym">
        <span className="logo-name">ABU HOMS</span>
        <span className="logo-sub">GYM</span>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="page-header">
      <div>
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Card({ title, actions, children, className = '' }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <div className="card-header">
          {title && <h2 className="card-title">{title}</h2>}
          {actions && <div className="card-actions">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatusBadge({ status }) {
  const { t } = useLang();
  const map = {
    active: 'success',
    expired: 'danger',
    handled: 'success',
    new: 'warning',
    upcoming: 'neutral',
    ended: 'danger',
    deactivated: 'danger',
    available: 'success',
    unavailable: 'danger',
  };
  return <span className={`badge badge-${map[status] || 'neutral'}`}>{t(`status.${status}`)}</span>;
}

export function Avatar({ name = '', size = 36 }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 360;
  const tones = ['#D92D35', '#241A18', '#8A5A44', '#B5452F', '#5B4A45', '#A81724'];
  const bg = tones[h % tones.length];
  return (
    <span className="avatar" style={{ width: size, height: size, background: bg, fontSize: size * 0.38 }} aria-hidden="true">
      {initials}
    </span>
  );
}

export function PersonCell({ name, sub }) {
  return (
    <span className="person-cell">
      <Avatar name={name} size={34} />
      <span>
        <span className="person-name">{name}</span>
        {sub && <span className="person-sub">{sub}</span>}
      </span>
    </span>
  );
}

export function SearchInput({ value, onChange, placeholder, onSubmit, autoFocus, className = '' }) {
  return (
    <form
      className={`search-input ${className}`}
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.(value);
      }}
    >
      <Search size={18} />
      <input
        type="search"
        value={value}
        autoFocus={autoFocus}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </form>
  );
}

/** Filter button with a dropdown of single-choice options (screenshot "Filter" button). */
export function FilterMenu({ value, options, onChange, label }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const current = options.find((o) => o.value === value);
  return (
    <div className="filter-menu" ref={ref}>
      <button type="button" className={`btn btn-filter ${value ? 'is-active' : ''}`} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <SlidersHorizontal size={16} />
        {value && current ? current.label : label || t('common.filter')}
      </button>
      {open && (
        <div className="dropdown">
          {options.map((o) => (
            <button
              type="button"
              key={o.value}
              className={`dropdown-item ${o.value === value ? 'selected' : ''}`}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
            >
              <span>{o.label}</span>
              {o.value === value && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function Field({ label, error, hint, children, className = '' }) {
  return (
    <label className={`field ${error ? 'has-error' : ''} ${className}`}>
      <span className="field-label">{label}</span>
      {children}
      {hint && !error && <span className="field-hint">{hint}</span>}
      {error && <span className="field-error">{error}</span>}
    </label>
  );
}

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      className={`toggle ${checked ? 'on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-knob" />
    </button>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={tab.value === value}
          className={`tab ${tab.value === value ? 'active' : ''}`}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
          {tab.badge ? <span className="tab-badge">{tab.badge}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <div className="empty-state">
      {Icon && <Icon size={36} />}
      {title && <h3>{title}</h3>}
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

export function Notice({ type = 'info', icon: Icon, children }) {
  return (
    <div className={`notice notice-${type}`}>
      {Icon && <Icon size={18} />}
      <div>{children}</div>
    </div>
  );
}

export function InfoRow({ label, value }) {
  return (
    <div className="info-row">
      <span className="info-label">{label}</span>
      <span className="info-value">{value}</span>
    </div>
  );
}
