// Arabic / English support (NFR 4.1). English is the default (D11); Arabic switches the
// whole layout to right-to-left.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import en from '../i18n/en.js';
import ar from '../i18n/ar.js';

const DICTS = { en, ar };
const STORAGE_KEY = 'ahg-language';
const LanguageContext = createContext(null);

function lookup(dict, key) {
  return key.split('.').reduce((o, k) => (o && o[k] !== undefined ? o[k] : undefined), dict);
}

function readStoredLang() {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return v === 'ar' || v === 'en' ? v : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readStoredLang);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* storage unavailable - keep in memory only */
    }
  }, [lang]);

  const t = useCallback(
    (key, vars) => {
      let s = lookup(DICTS[lang], key);
      if (s === undefined) s = lookup(en, key);
      if (s === undefined) return key;
      if (vars) {
        for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
      }
      return s;
    },
    [lang]
  );

  const value = useMemo(() => {
    const locale = lang === 'ar' ? 'ar-EG' : 'en-GB';
    const num = new Intl.NumberFormat(locale);
    const money = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 });
    const dateFmt = new Intl.DateTimeFormat(locale, { day: '2-digit', month: 'short', year: 'numeric' });
    const timeFmt = new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit', hour12: true });
    const weekdayFmt = new Intl.DateTimeFormat(locale, { weekday: 'long' });

    const toDate = (s) => {
      if (!s) return null;
      const [d, tm = '00:00:00'] = String(s).split(' ');
      const [y, m, day] = d.split('-').map(Number);
      const [hh, mm, ss] = tm.split(':').map(Number);
      return new Date(y, m - 1, day, hh || 0, mm || 0, ss || 0);
    };

    return {
      lang,
      dir: lang === 'ar' ? 'rtl' : 'ltr',
      setLang: setLangState,
      toggleLang: () => setLangState((l) => (l === 'ar' ? 'en' : 'ar')),
      t,
      // Localized content field: name_en / name_ar -> falls back to English when Arabic is empty.
      L: (obj, field) => (lang === 'ar' && obj?.[`${field}_ar`] ? obj[`${field}_ar`] : obj?.[`${field}_en`] ?? ''),
      fmt: {
        number: (n) => num.format(n ?? 0),
        money: (n) => money.format(n ?? 0),
        date: (s) => (s ? dateFmt.format(toDate(s)) : '—'),
        time: (s) => {
          if (!s) return '—';
          const tm = String(s).includes(' ') ? String(s).split(' ')[1] : String(s);
          return timeFmt.format(toDate(`2000-01-01 ${tm}`));
        },
        dateTime: (s) => (s ? `${dateFmt.format(toDate(s))} - ${timeFmt.format(toDate(s))}` : '—'),
        // 0 = Sunday ... 6 = Saturday (4 Jan 2026 was a Sunday)
        weekday: (d) => weekdayFmt.format(new Date(2026, 0, 4 + Number(d))),
      },
    };
  }, [lang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLang = () => useContext(LanguageContext);
