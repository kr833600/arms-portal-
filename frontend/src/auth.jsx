import { createContext, useContext, useEffect, useState } from 'react';
import { api, ensureCsrf } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      await ensureCsrf();
      try {
        setUser(await api('/auth/me/'));
      } catch (e) {
        setUser(null);
      }
      setLoading(false);
    })();
  }, []);

  const login = async (username, password) => {
    const u = await api('/auth/login/', { method: 'POST', body: { username, password } });
    setUser(u);
    return u;
  };
  const register = async (payload) => {
    const u = await api('/auth/register/', { method: 'POST', body: payload });
    setUser(u);
    return u;
  };
  const logout = async () => {
    try {
      await api('/auth/logout/', { method: 'POST' });
    } finally {
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
