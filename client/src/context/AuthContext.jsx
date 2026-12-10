// Logged-in staff user (UC-01). Customers never log in.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { get, post, onUnauthorized } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    get('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
    // Session expired or account deactivated -> back to the login page.
    onUnauthorized(() => setUser(null));
  }, []);

  const login = useCallback(async (email, password) => {
    const d = await post('/auth/login', { email, password });
    setUser(d.user);
    return d.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await post('/auth/logout');
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout }), [user, loading, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);

// Landing page for each role after login (UC-01 step 3).
export const homeFor = (role) => (role === 'trainer' ? '/app/schedule' : '/app/dashboard');
