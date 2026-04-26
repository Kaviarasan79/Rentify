import { createContext, useContext, useEffect, useState } from 'react';
import { apiRequest, setSession } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('rentify_token') || '');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function hydrate() {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const data = await apiRequest('/auth/me', { token });
        if (!cancelled) {
          setUser(data.user);
        }
      } catch (error) {
        if (!cancelled) {
          setToken('');
          setSession('');
          setUser(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    hydrate();

    return () => {
      cancelled = true;
    };
  }, [token]);

  async function login(email, password) {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password }
    });

    setToken(data.token);
    setSession(data.token);
    setUser(data.user);
    return data.user;
  }

  async function register(payload) {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: payload
    });

    setToken(data.token);
    setSession(data.token);
    setUser(data.user);
    return data.user;
  }

  async function refreshUser() {
    if (!token) {
      return null;
    }

    const data = await apiRequest('/auth/me', { token });
    setUser(data.user);
    return data.user;
  }

  async function updateProfile(payload) {
    const data = await apiRequest('/auth/me', {
      method: 'PATCH',
      body: payload
    });
    setUser(data.user);
    return data.user;
  }

  function logout() {
    setToken('');
    setSession('');
    setUser(null);
  }

  const value = {
    user,
    token,
    loading,
    isAuthenticated: Boolean(user && token),
    login,
    register,
    refreshUser,
    updateProfile,
    logout,
    setUser
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
