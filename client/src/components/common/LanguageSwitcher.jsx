import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Globe, Check } from 'lucide-react';
import { useLang } from '../../context/LanguageContext.jsx';

const LANGS = [
  { value: 'en', label: 'English' },
  { value: 'ar', label: 'العربية' },
];

export default function LanguageSwitcher({ className = '' }) {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const current = LANGS.find((l) => l.value === lang);
  return (
    <div className={`lang-switch ${className}`} ref={ref}>
      <button type="button" className="lang-btn" onClick={() => setOpen((o) => !o)} aria-label={t('common.language')} aria-expanded={open}>
        <Globe size={18} />
        <span>{current.label}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="dropdown dropdown-end">
          {LANGS.map((l) => (
            <button
              key={l.value}
              type="button"
              lang={l.value}
              className={`dropdown-item ${l.value === lang ? 'selected' : ''}`}
              onClick={() => {
                setLang(l.value);
                setOpen(false);
              }}
            >
              <span>{l.label}</span>
              {l.value === lang && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
