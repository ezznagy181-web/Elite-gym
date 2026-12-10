import { useCallback } from 'react';
import { useLang } from '../context/LanguageContext.jsx';

// Translates API error codes into messages in the current language.
export function useApiError() {
  const { t } = useLang();
  const message = useCallback(
    (err) => {
      const code = err?.code || 'SERVER_ERROR';
      const key = `errors.${code}`;
      const s = t(key, err?.data);
      return s === key ? t('errors.SERVER_ERROR') : s;
    },
    [t]
  );
  const fields = useCallback(
    (err) => {
      const out = {};
      for (const [f, code] of Object.entries(err?.data?.fields || {})) {
        const key = `errors.${code}`;
        const s = t(key);
        out[f] = s === key ? t('errors.INVALID_TEXT') : s;
      }
      return out;
    },
    [t]
  );
  return { message, fields };
}
