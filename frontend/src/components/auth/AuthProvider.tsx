'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authApi, setAuthToken, getAuthToken, removeAuthToken } from '../../lib/api';

export type UserRole = 'ADMIN' | 'MANAGER' | 'RECEPTIONIST' | 'STYLIST' | 'CUSTOMER';

interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatar?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, fullName: string, phone?: string) => Promise<void>;
  logout: () => void;
  isAdmin: boolean;
  isStaff: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // On load, if a token exists, verify it against the backend rather than
    // trusting anything stored client-side. This is what actually protects
    // the dashboard - a stale/forged/expired token is rejected here.
    const token = getAuthToken();
    if (!token) {
      setIsLoading(false);
      return;
    }

    authApi
      .getProfile()
      .then((res) => {
        if (res.success && res.data?.user) {
          setUser(res.data.user);
        } else {
          removeAuthToken();
        }
      })
      .catch(() => {
        // Token invalid/expired
        removeAuthToken();
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (email: string, password: string) => {
    setError(null);
    const res = await authApi.login(email, password);
    if (!res.success || !res.data) {
      throw new Error(res.error || 'Login failed');
    }
    setAuthToken(res.data.token);
    setUser(res.data.user);
  };

  const register = async (email: string, password: string, fullName: string, phone?: string) => {
    setError(null);
    const res = await authApi.register(email, password, fullName, phone);
    if (!res.success || !res.data) {
      throw new Error(res.error || 'Registration failed');
    }
    setAuthToken(res.data.token);
    setUser(res.data.user);
  };

  const logout = () => {
    setUser(null);
    removeAuthToken();
  };

  const isAdmin = user?.role === 'ADMIN' || user?.role === 'MANAGER';
  const isStaff = ['STYLIST', 'RECEPTIONIST'].includes(user?.role || '');

  return (
    <AuthContext.Provider value={{ user, isLoading, error, login, register, logout, isAdmin, isStaff }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
