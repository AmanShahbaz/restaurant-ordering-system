import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { saveSession, clearSession, getStoredUser, getToken, SESSION_EXPIRED } from '../services/session.js';
import { connectRealtime, disconnectRealtime } from '../services/realtime.js';
import { createUser } from '../models/User.js';
import { useToast } from './ToastContext.jsx';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const notify = useToast();
  const [user, setUser] = useState(() => {
    try {
      return createUser(getStoredUser());
    } catch {
      return null;
    }
  });

  // Open the WebSocket for everyone: logged-in users get their orders, and
  // visitors get live menu changes. Reconnects with the new token on login.
  useEffect(() => {
    connectRealtime(getToken());
    return () => disconnectRealtime();
  }, [user]);

  // Log out when the token expires, the account is deleted or its role changes
  useEffect(() => {
    const onExpired = () => {
      if (!getToken()) return; // already logged out
      clearSession();
      setUser(null);
      notify('Please log in again', 'error');
    };
    window.addEventListener(SESSION_EXPIRED, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired);
  }, [notify]);

  async function login(credentials) {
    const { token, user: data } = await api.login(credentials);
    saveSession(token, data);
    const u = createUser(data);
    setUser(u);
    return u;
  }

  async function register(details) {
    const { token, user: data } = await api.register(details);
    saveSession(token, data);
    const u = createUser(data);
    setUser(u);
    return u;
  }

  function logout() {
    clearSession();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
