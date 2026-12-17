import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { UserRole } from '../types/api';
import { useToast } from './ToastContext';

interface AuthSession {
  nisn: string;
  role: UserRole;
  token: string;
}

interface AuthContextValue {
  session: AuthSession | null;
  isAuthenticated: boolean;
  saveSession: (nisn: string, role: UserRole, token: string) => void;
  logout: () => void;
}

const KEY_NISN = 'pp_nisn';
const KEY_ROLE = 'pp_role';
const KEY_TOKEN = 'pp_token';

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredSession(): AuthSession | null {
  const nisn = localStorage.getItem(KEY_NISN);
  const role = localStorage.getItem(KEY_ROLE);
  const token = localStorage.getItem(KEY_TOKEN);
  if (nisn && token && (role === 'admin' || role === 'siswa')) {
    return { nisn, role, token };
  }
  return null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const { showToast } = useToast();
  const [session, setSession] = useState<AuthSession | null>(() =>
    readStoredSession()
  );

  const saveSession = useCallback(
    (nisn: string, role: UserRole, token: string) => {
      localStorage.setItem(KEY_NISN, nisn);
      localStorage.setItem(KEY_ROLE, role);
      localStorage.setItem(KEY_TOKEN, token);
      setSession({ nisn, role, token });
    },
    []
  );

  const logout = useCallback(() => {
    localStorage.removeItem(KEY_NISN);
    localStorage.removeItem(KEY_ROLE);
    localStorage.removeItem(KEY_TOKEN);
    setSession(null);
  }, []);

  // Otomatis bersihkan sesi dan arahkan ke Login saat token JWT kedaluwarsa (HTTP 401)
  useEffect(() => {
    const handleUnauthorized = () => {
      localStorage.removeItem(KEY_NISN);
      localStorage.removeItem(KEY_ROLE);
      localStorage.removeItem(KEY_TOKEN);
      setSession(null);
      showToast(
        'Sesi login Anda telah berakhir. Silakan masuk kembali.',
        'info'
      );
    };
    window.addEventListener('pp:unauthorized', handleUnauthorized);
    return () => {
      window.removeEventListener('pp:unauthorized', handleUnauthorized);
    };
  }, [showToast]);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      isAuthenticated: session !== null,
      saveSession,
      logout,
    }),
    [session, saveSession, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
