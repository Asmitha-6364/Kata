import { ReactNode, useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../hooks/useToast';
import {
  clearStoredToken,
  getStoredToken,
  isTokenExpired,
  registerUnauthorizedListener,
  setStoredToken,
} from '../services/api';
import { authService, LoginRequest, RegisterRequest } from '../services/auth.service';
import { User } from '../types/api';
import { AuthContext, AuthContextValue } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const { showToast } = useToast();

  const logout = useCallback(() => {
    clearStoredToken();
    setUser(null);
  }, []);

  useEffect(() => {
    registerUnauthorizedListener(() => {
      setUser(null);
      showToast({
        type: 'error',
        title: 'Session expired',
        message: 'Your session expired. Please sign in again.',
      });
    });

    return () => registerUnauthorizedListener(null);
  }, [showToast]);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      const token = getStoredToken();
      if (!token) {
        if (active) setIsLoading(false);
        return;
      }

      if (isTokenExpired(token)) {
        clearStoredToken();
        if (active) setIsLoading(false);
        return;
      }

      try {
        const currentUser = await authService.getCurrentUser();
        if (active) {
          setUser(currentUser);
        }
      } catch {
        clearStoredToken();
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void hydrateSession();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (credentials: LoginRequest): Promise<User> => {
    const result = await authService.login(credentials);
    setStoredToken(result.accessToken);
    setUser(result.user);
    return result.user;
  }, []);

  const register = useCallback(async (payload: RegisterRequest): Promise<User> => {
    const result = await authService.register(payload);
    setStoredToken(result.accessToken);
    setUser(result.user);
    return result.user;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'ADMIN',
      isLoading,
      login,
      register,
      logout,
    }),
    [user, isLoading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
