import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { authApi } from '../api/services';
import {
  getStoredToken,
  getStoredUserRaw,
  setStoredToken,
  setStoredUserRaw,
  setUnauthorizedListener,
} from '../api/httpClient';
import type { LoginInput, RegisterInput, Role, User } from '../types/api';

interface AuthContextValue {
  user: User | null;
  token: string | null;
  role: Role | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  sessionNotice: string | null;
  login: (credentials: LoginInput) => Promise<User>;
  register: (payload: RegisterInput) => Promise<User>;
  logout: () => void;
  refreshProfile: () => Promise<User | null>;
  clearSessionNotice: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function parseStoredUser(): User | null {
  try {
    const raw = getStoredUserRaw();
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<User | null>(() => parseStoredUser());
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredToken()));
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const clearSession = useCallback((notice?: string) => {
    setStoredToken(null);
    setStoredUserRaw(null);
    setToken(null);
    setUser(null);
    if (notice) {
      setSessionNotice(notice);
    }
  }, []);

  const persistSession = useCallback((accessToken: string, authUser: User) => {
    setStoredToken(accessToken);
    setStoredUserRaw(JSON.stringify(authUser));
    setToken(accessToken);
    setUser(authUser);
    setSessionNotice(null);
  }, []);

  const refreshProfile = useCallback(async (): Promise<User | null> => {
    const currentToken = getStoredToken();
    if (!currentToken) {
      setIsLoading(false);
      return null;
    }

    try {
      const profile = await authApi.profile();
      setStoredUserRaw(JSON.stringify(profile));
      setUser(profile);
      return profile;
    } catch {
      clearSession('Tu sesión anterior expiró o el token dejó de ser válido (401).');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    setUnauthorizedListener(() => {
      clearSession('Tu sesión expiró o no está autorizada (401). Inicia sesión nuevamente.');
    });
    return () => setUnauthorizedListener(null);
  }, [clearSession]);

  useEffect(() => {
    if (token) {
      void refreshProfile();
    } else {
      setIsLoading(false);
    }
  }, [token, refreshProfile]);

  const login = useCallback(
    async (credentials: LoginInput): Promise<User> => {
      const result = await authApi.login(credentials);
      persistSession(result.access_token, result.user);
      return result.user;
    },
    [persistSession],
  );

  const register = useCallback(
    async (payload: RegisterInput): Promise<User> => {
      const result = await authApi.register(payload);
      persistSession(result.access_token, result.user);
      return result.user;
    },
    [persistSession],
  );

  const logout = useCallback(() => {
    clearSession();
  }, [clearSession]);

  const clearSessionNotice = useCallback(() => {
    setSessionNotice(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      role: user?.role ?? null,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === 'admin',
      isLoading,
      sessionNotice,
      login,
      register,
      logout,
      refreshProfile,
      clearSessionNotice,
    }),
    [
      user,
      token,
      isLoading,
      sessionNotice,
      login,
      register,
      logout,
      refreshProfile,
      clearSessionNotice,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider');
  }
  return ctx;
}
