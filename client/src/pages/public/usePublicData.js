import { useEffect, useState } from 'react';
import { get } from '../../api/client.js';

// Loads public website data (plans, active offers, trainers) - no login needed (UC-02).
export function usePublicData(kinds) {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const key = kinds.join(',');
  useEffect(() => {
    let alive = true;
    Promise.all(key.split(',').map((k) => get(`/public/${k}`).then((d) => [k, d.items])))
      .then((entries) => alive && setData(Object.fromEntries(entries)))
      .catch(() => alive && setError(true))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [key]);
  return { ...data, loading, error };
}
