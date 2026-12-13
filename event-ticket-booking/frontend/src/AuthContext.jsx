import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { api, tokenStore } from './api';

const AuthContext = createContext(null);
const USER_KEY = 'stubly_user';

const loadUser = () => {
  try {
    return tokenStore.get() ? JSON.parse(localStorage.getItem(USER_KEY)) : null;
  } catch {
    return null;
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);

  const finishAuth = useCallback(({ token, user: nextUser }) => {
    tokenStore.set(token);
    localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAdmin: user?.role === 'admin',
      login: async (credentials) => finishAuth(await api('/auth/login', { method: 'POST', body: credentials })),
      register: async (details) => finishAuth(await api('/auth/register', { method: 'POST', body: details })),
      logout: () => {
        tokenStore.clear();
        localStorage.removeItem(USER_KEY);
        setUser(null);
      },
    }),
    [user, finishAuth],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
