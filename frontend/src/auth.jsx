import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

// Halaman awal setelah login, sesuai role
export const homeFor = (role) => (role === 'superadmin' ? '/admin' : '/dashboard');

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null); // { user, tenant }
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    if (!localStorage.getItem('token')) {
      setSession(null);
      setLoading(false);
      return;
    }
    try {
      setSession(await api('/auth/me'));
    } catch {
      setSession(null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const onLogout = (e) => {
      setSession(null);
      setNotice(e.detail || '');
    };
    window.addEventListener('logout', onLogout);
    return () => window.removeEventListener('logout', onLogout);
  }, [refresh]);

  // Warna tema mengikuti pengaturan toko = bukti "configurable per tenant"
  useEffect(() => {
    document.documentElement.style.setProperty('--primary', session?.tenant?.primary_color || '#2563eb');
  }, [session]);

  const saveLogin = (data) => {
    localStorage.setItem('token', data.token);
    setNotice('');
    setSession({ user: data.user, tenant: data.tenant });
  };
  const logout = () => {
    localStorage.removeItem('token');
    setSession(null);
  };
  const setTenant = (tenant) => setSession((s) => ({ ...s, tenant }));

  return (
    <AuthContext.Provider value={{ session, loading, notice, saveLogin, logout, setTenant, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}
