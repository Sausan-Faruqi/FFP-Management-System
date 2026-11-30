// Holds the logged-in user so every page can read it (user.role, user.full_name).
import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // On page refresh: if a token exists, ask the backend who we are.
  useEffect(() => {
    if (!sessionStorage.getItem('ffp_token')) { setLoading(false); return; }
    api('/auth/me')
      .then((me) => setUser(me.user || me))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(username, password) {
    const data = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
    sessionStorage.setItem('ffp_token', data.token);
    const me = await api('/auth/me');
    setUser(me.user || me);
  }

  function logout() {
    sessionStorage.removeItem('ffp_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
