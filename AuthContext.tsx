import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PropsWithChildren,
} from 'react';
import { apiFetch, ApiError } from '../api';
import {
  normaliseUser,
  type AuthResponse,
  type AuthUser,
  type LoginCredentials,
  type RegisterCredentials,
} from './auth-types';

interface AuthContextValue {
  user: AuthUser | null;
  accessToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<AuthUser | null>;
  apiRequest: <T>(path: string, init?: RequestInit) => Promise<T>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const tokenRef = useRef<string | null>(null);
  const refreshPromiseRef = useRef<Promise<string | null> | null>(null);
  const restorePromiseRef = useRef<Promise<void> | null>(null);

  const updateToken = useCallback((token: string | null) => {
    tokenRef.current = token;
    setAccessToken(token);
  }, []);

  const rotateRefreshToken = useCallback((): Promise<string | null> => {
    if (refreshPromiseRef.current) return refreshPromiseRef.current;

    const refreshPromise = apiFetch<AuthResponse>('/auth/refresh', { method: 'POST' })
      .then((result) => {
        if (!result?.accessToken) throw new Error('The refresh response did not include an access token.');
        updateToken(result.accessToken);
        setUser(normaliseUser(result.user));
        return result.accessToken;
      })
      .catch(() => {
        updateToken(null);
        setUser(null);
        return null;
      })
      .finally(() => {
        refreshPromiseRef.current = null;
      });

    refreshPromiseRef.current = refreshPromise;
    return refreshPromise;
  }, [updateToken]);

  const apiRequest = useCallback(async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
    try {
      return await apiFetch<T>(path, init, tokenRef.current);
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 401 || path === '/auth/refresh') {
        throw error;
      }

      const refreshedToken = await rotateRefreshToken();
      if (!refreshedToken) throw error;
      return apiFetch<T>(path, init, refreshedToken);
    }
  }, [rotateRefreshToken]);

  const refreshMe = useCallback(async (): Promise<AuthUser | null> => {
    if (!tokenRef.current) return null;
    const current = await apiRequest<AuthUser | Record<string, unknown>>('/users/me');
    const normalised = normaliseUser(current);
    setUser(normalised);
    return normalised;
  }, [apiRequest]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const result = await apiFetch<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    updateToken(result.accessToken);
    setUser(normaliseUser(result.user));
  }, [updateToken]);

  const register = useCallback(async (credentials: RegisterCredentials) => {
    const result = await apiFetch<AuthResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
    updateToken(result.accessToken);
    setUser(normaliseUser(result.user));
  }, [updateToken]);

  const logout = useCallback(async () => {
    try {
      await apiFetch<{ message: string }>('/auth/logout', { method: 'POST' });
    } finally {
      updateToken(null);
      setUser(null);
    }
  }, [updateToken]);

  useEffect(() => {
    if (restorePromiseRef.current) return;

    const restore = (async () => {
      try {
        const token = await rotateRefreshToken();
        if (token) {
          const restoredUser = await apiFetch<AuthUser | Record<string, unknown>>('/users/me', {}, token);
          setUser(normaliseUser(restoredUser));
        }
      } catch {
        updateToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    })();

    restorePromiseRef.current = restore;
  }, [rotateRefreshToken, updateToken]);

  const value = useMemo<AuthContextValue>(() => ({
    user,
    accessToken,
    isLoading,
    isAuthenticated: Boolean(user),
    login,
    register,
    logout,
    refreshMe,
    apiRequest,
  }), [user, accessToken, isLoading, login, register, logout, refreshMe, apiRequest]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
