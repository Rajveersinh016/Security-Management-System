import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import api from '../services/api';
import type { UserProfile } from '../types';

interface LoginResponse {
  access_token: string;
  token_type: string;
  role: string;
  user_id: number;
  full_name: string;
  email: string;
}

interface AuthContextType {
  user: UserProfile | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
  hasRole: (role: string | string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** Read token from either key (backward compat) */
function readToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('pgp_token') ?? window.localStorage.getItem('securegate_token');
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(readToken);

  const loadUser = async () => {
    const savedToken = readToken();
    if (!savedToken) return;
    try {
      const res = await api.get<UserProfile>('/auth/me');
      setUser(res.data);
      setToken(savedToken);
    } catch {
      window.localStorage.removeItem('pgp_token');
      window.localStorage.removeItem('securegate_token');
      setToken(null);
      setUser(null);
    }
  };

  useEffect(() => {
    void loadUser();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post<LoginResponse>('/auth/login', { email, password });
    const { access_token } = res.data;
    window.localStorage.setItem('pgp_token', access_token);
    window.localStorage.setItem('securegate_token', access_token);
    setToken(access_token);
    setUser({
      id: res.data.user_id,
      email: res.data.email,
      full_name: res.data.full_name,
      role: res.data.role,
      is_active: true,
    });
  };

  const logout = () => {
    window.localStorage.removeItem('pgp_token');
    window.localStorage.removeItem('securegate_token');
    setToken(null);
    setUser(null);
  };

  const hasRole = (role: string | string[]) => {
    if (!user) return false;
    const roles = Array.isArray(role) ? role : [role];
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isAuthenticated: !!token, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
