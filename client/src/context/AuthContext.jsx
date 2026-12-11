import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [org, setOrg] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    api
      .get('/auth/me')
      .then((data) => setOrg(data.org))
      .catch(() => setOrg(null))
      .finally(() => setReady(true));
  }, []);

  const login = async (email, password) => {
    const data = await api.post('/auth/login', { email, password });
    setOrg(data.org);
    return data.org;
  };

  const signup = async (formData) => {
    const data = await api.post('/auth/signup', formData);
    setOrg(data.org);
    return data.org;
  };

  const logout = async () => {
    await api.post('/auth/logout').catch(() => {});
    setOrg(null);
  };

  return <AuthContext.Provider value={{ org, ready, login, signup, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
