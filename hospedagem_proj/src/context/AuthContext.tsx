import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getDb } from '../database/db';
import { authenticate, createUser, findUserById } from '../database/repositories/userRepository';
import { clearSession, getSessionUserId, saveSession } from '../services/storageService';
import type { NewUser, User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  initError: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (data: NewUser) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        await getDb();
        const userId = await getSessionUserId();
        if (userId) {
          const saved = await findUserById(userId);
          if (saved) setUser(saved);
          else await clearSession();
        }
      } catch (error) {
        console.error(error);
        setInitError('Não foi possível iniciar o banco de dados.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const logged = await authenticate(email, password);
    await saveSession(logged.id);
    setUser(logged);
  }, []);

  const register = useCallback(async (data: NewUser) => {
    const created = await createUser(data);
    await saveSession(created.id);
    setUser(created);
  }, []);

  const logout = useCallback(async () => {
    await clearSession();
    setUser(null);
  }, []);

  const userId = user?.id;
  const refreshUser = useCallback(async () => {
    if (!userId) return;
    const updated = await findUserById(userId);
    if (updated) setUser(updated);
  }, [userId]);

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, initError, login, register, logout, refreshUser }),
    [user, loading, initError, login, register, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return context;
}

export function useUser(): User {
  const { user } = useAuth();
  const lastUser = useRef<User | null>(user);
  if (user) lastUser.current = user;
  if (!lastUser.current) throw new Error('Nenhum usuário logado.');
  return lastUser.current;
}
