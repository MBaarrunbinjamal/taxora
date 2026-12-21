import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { endpoints, tokenStorage } from '../services/apiClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    if (!tokenStorage.get()) {
      setUser(null);
      return null;
    }
    try {
      const response = await endpoints.profile();
      const currentUser = response?.user || null;
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      if (error.status === 401 || error.status === 403) tokenStorage.clear();
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => setUser(null);
    window.addEventListener('taxora:unauthorized', handleUnauthorized);
    let active = true;
    const restore = async () => {
      if (!tokenStorage.get()) {
        if (active) setLoading(false);
        return;
      }
      await refreshUser();
      if (active) setLoading(false);
    };
    restore();
    return () => {
      active = false;
      window.removeEventListener('taxora:unauthorized', handleUnauthorized);
    };
  }, [refreshUser]);

  const login = useCallback(async credentials => {
    const response = await endpoints.login(credentials);
    if (!response?.token || !response?.user) throw new Error('Login response did not include a valid session.');
    tokenStorage.set(response.token);
    setUser(response.user);
    return response;
  }, []);

  const signup = useCallback(payload => endpoints.signup(payload), []);

  const verifyEmail = useCallback(async verificationToken => {
    const response = await endpoints.verifyEmail(verificationToken);
    if (response?.token) tokenStorage.set(response.token);
    setUser(response?.user || null);
    return response;
  }, []);

  const logout = useCallback(async () => {
    try {
      if (tokenStorage.get()) await endpoints.logout();
    } finally {
      tokenStorage.clear();
      setUser(null);
    }
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    isAuthenticated: Boolean(user),
    isAdmin: ['admin', 'super_admin'].includes(user?.role),
    login,
    signup,
    verifyEmail,
    logout,
    refreshUser
  }), [user, loading, login, signup, verifyEmail, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
