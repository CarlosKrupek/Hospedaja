import AsyncStorage from '@react-native-async-storage/async-storage';

// Persistência local simples (chave/valor) com AsyncStorage
const KEYS = {
  session: '@hospedaja:session',
  recentSearches: '@hospedaja:recentSearches',
  theme: '@hospedaja:theme',
} as const;

// Preferência de tema escolhida pelo usuário (claro, escuro ou do sistema)
export type StoredTheme = 'light' | 'dark' | 'system';

export async function saveThemePreference(theme: StoredTheme): Promise<void> {
  await AsyncStorage.setItem(KEYS.theme, theme);
}

export async function getThemePreference(): Promise<StoredTheme | null> {
  try {
    const value = await AsyncStorage.getItem(KEYS.theme);
    return value === 'light' || value === 'dark' || value === 'system' ? value : null;
  } catch {
    return null;
  }
}

interface Session {
  userId: number;
  savedAt: number;
}

export async function saveSession(userId: number): Promise<void> {
  const session: Session = { userId, savedAt: Date.now() };
  await AsyncStorage.setItem(KEYS.session, JSON.stringify(session));
}

export async function getSessionUserId(): Promise<number | null> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.session);
    return raw ? (JSON.parse(raw) as Session).userId : null;
  } catch {
    return null;
  }
}

export async function clearSession(): Promise<void> {
  await AsyncStorage.removeItem(KEYS.session);
}

export async function getRecentSearches(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.recentSearches);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((t): t is string => typeof t === 'string') : [];
  } catch {
    return [];
  }
}

export async function addRecentSearch(term: string): Promise<string[]> {
  const current = await getRecentSearches();
  const updated = [term, ...current.filter((t) => t.toLowerCase() !== term.toLowerCase())].slice(0, 5);
  await AsyncStorage.setItem(KEYS.recentSearches, JSON.stringify(updated));
  return updated;
}
