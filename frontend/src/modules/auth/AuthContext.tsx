'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import Cookies from 'js-cookie';
import {jwtDecode} from 'jwt-decode';

interface User {
  id: string;
  email: string;
  role: string;
  full_name: string;
}

interface AuthContextType {
  user: User | null;
  login: (token: string) => void;
  logout: () => void;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = Cookies.get('token');
    if (token) {
      try {
        const decoded: any = jwtDecode(token);
        setUser({
          id: decoded.sub,
          email: decoded.email,
          role: decoded.role,
          full_name: decoded.full_name,
        });
      } catch (error) {
        console.error('Invalid token', error);
        Cookies.remove('token');
      }
    }
    setLoading(false);
  }, []);

  const login = (token: string) => {
    Cookies.set('token', token, { expires: 2 / 24 }); // 2 hours
    const decoded: any = jwtDecode(token);
    setUser({
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
      full_name: decoded.full_name,
    });
  };

  const logout = useCallback((reason?: string) => {
    Cookies.remove('token');
    setUser(null);
    if (reason === 'timeout') {
      window.location.href = '/login?reason=timeout';
    } else {
      window.location.href = '/login';
    }
  }, []);

  // Use a ref to store the latest logout function to avoid circular dependencies in the effect
  const logoutRef = useRef(logout);
  useEffect(() => {
    logoutRef.current = logout;
  }, [logout]);

  useEffect(() => {
    if (!user) return; // Only track activity when logged in

    let timeoutId: NodeJS.Timeout;
    const IDLE_TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes

    const resetTimer = () => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        logoutRef.current('timeout');
      }, IDLE_TIMEOUT_MS);
    };

    resetTimer(); // Initialize timer

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart'];
    events.forEach(event => window.addEventListener(event, resetTimer, { passive: true }));

    return () => {
      clearTimeout(timeoutId);
      events.forEach(event => window.removeEventListener(event, resetTimer));
    };
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
