import React, { createContext, useState, useEffect, useCallback } from 'react';
import { authApi } from '../api/auth.api.js';
import { setAccessToken } from '../api/axios.js';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setTokenState] = useState(null);
  const [loading, setLoading] = useState(true);

  // Sync token state to in-memory axios store
  const updateAccessToken = useCallback((newToken) => {
    setTokenState(newToken);
    setAccessToken(newToken);
  }, []);

  // Silent Refresh on initial load: Maintains authentication state on page reload
  useEffect(() => {
    let isMounted = true;

    const initializeAuth = async () => {
      try {
        // Attempt silent refresh using HttpOnly cookie
        const { data } = await authApi.refreshToken();
        if (isMounted && data.success && data.data?.accessToken) {
          updateAccessToken(data.data.accessToken);
          setUser(data.data.user);
        }
      } catch (error) {
        // User is not logged in or cookie expired - normal initial state
        if (isMounted) {
          updateAccessToken(null);
          setUser(null);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    // Listen for unauthorized events emitted by Axios interceptor
    const handleUnauthorized = () => {
      updateAccessToken(null);
      setUser(null);
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => {
      isMounted = false;
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, [updateAccessToken]);

  // Login action
  const login = async (email, password) => {
    const { data } = await authApi.login({ email, password });
    if (data.success && data.data) {
      updateAccessToken(data.data.accessToken);
      setUser(data.data.user);
      return data;
    }
  };

  // Verify email action (also completes registration and signs user in)
  const verifyEmail = async (email, otp) => {
    const { data } = await authApi.verifyEmail({ email, otp });
    if (data.success && data.data) {
      updateAccessToken(data.data.accessToken);
      setUser(data.data.user);
      return data;
    }
  };

  // Logout action (current device)
  const logout = async () => {
    try {
      await authApi.logout();
    } finally {
      updateAccessToken(null);
      setUser(null);
    }
  };

  // Logout all devices
  const logoutAll = async () => {
    try {
      await authApi.logoutAll();
    } finally {
      updateAccessToken(null);
      setUser(null);
    }
  };

  const refreshUser = async () => {
    try {
      const { data } = await authApi.getMe();
      if (data.success && data.data?.user) {
        setUser(data.data.user);
      }
    } catch (err) {
      console.error('Failed to refresh user:', err);
    }
  };

  const value = {
    user,
    accessToken: token,
    isAuthenticated: !!user && !!token,
    loading,
    login,
    verifyEmail,
    logout,
    logoutAll,
    refreshUser
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
