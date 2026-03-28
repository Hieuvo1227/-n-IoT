'use client';

import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import Cookies from 'js-cookie';
import {jwtDecode} from 'jwt-decode';
import apiClient from '@/lib/api-client';

interface User {
  id: string;
  email: string;
  roles: string[];
  full_name: string;
  avatar_url: string | null;
}

interface AuthContextType {
  user: User | null;
  login: (token: string) => void;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const token = Cookies.get('token');
    if (!token) return;

    try {
      const res = await apiClient.get('/auth/me');
      const dbUser = res.data;
      const roles = dbUser.roles?.map((r: any) => 
        typeof r === 'string' ? r : r.role_name
      ) || ['USER'];
      
      setUser({
        id: dbUser.id,
        email: dbUser.email,
        roles: roles,
        full_name: dbUser.full_name,
        avatar_url: dbUser.avatar_url,
      });
    } catch (error: any) {
      console.error('Failed to refresh profile', error);
      // If 401 or 404, the user session is invalid (e.g. database reset)
      if (error.response?.status === 401 || error.response?.status === 404) {
        Cookies.remove('token');
        localStorage.removeItem('sams_user'); // Just in case
        setUser(null);
        window.location.href = '/login?reason=session_invalid';
      }
    }
  }, []);

  useEffect(() => {
    const initAuth = async () => {
      const token = Cookies.get('token');
      if (token) {
        setLoading(true);
        try {
          const decoded: any = jwtDecode(token);
          // Initial state from token (optimistic)
          setUser({
            id: decoded.sub,
            email: decoded.email,
            roles: decoded.roles || ['USER'],
            full_name: decoded.full_name,
            avatar_url: decoded.avatar_url || null,
          });
          
          // Sync with DB for latest data and status confirmation
          await refreshProfile();
        } catch (error) {
          console.error('Invalid token during init', error);
          Cookies.remove('token');
          setUser(null);
        }
      }
      setLoading(false);
    };

    initAuth();
  }, [refreshProfile]);

  const login = (token: string) => {
    Cookies.set('token', token, { expires: 1/12 }); // 2 hours
    const decoded: any = jwtDecode(token);
    setUser({
      id: decoded.sub,
      email: decoded.email,
      roles: decoded.roles || ['USER'],
      full_name: decoded.full_name,
      avatar_url: decoded.avatar_url || null,
    });
    refreshProfile(); // Get full data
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
    <AuthContext.Provider value={{ user, login, logout, refreshProfile, loading }}>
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
