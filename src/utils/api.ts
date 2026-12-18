import { UserProfile, UserProgress } from '../types/game';

const TOKEN_KEY = 'trilho_a_dois_token';
const LOCAL_USER_KEY = 'trilho_a_dois_local_user';

export function getStoredToken(): string {
  return localStorage.getItem(TOKEN_KEY) || '';
}

export function setStoredToken(token: string) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function saveLocalFallbackUser(user: UserProfile | null) {
  if (user) localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(user));
  else localStorage.removeItem(LOCAL_USER_KEY);
}

export function loadLocalFallbackUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(LOCAL_USER_KEY);
    return raw ? (JSON.parse(raw) as UserProfile) : null;
  } catch {
    return null;
  }
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Erro de comunicação com o servidor.');
  }
  return data as T;
}

export async function registerAccount(payload: {
  username: string;
  displayName: string;
  password: string;
}): Promise<UserProfile> {
  const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setStoredToken(res.token);
  saveLocalFallbackUser(res.user);
  return res.user;
}

export async function loginAccount(payload: {
  username: string;
  password: string;
}): Promise<UserProfile> {
  const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  setStoredToken(res.token);
  saveLocalFallbackUser(res.user);
  return res.user;
}

export async function loginAsGuest(displayName = 'Casal Explorador'): Promise<UserProfile> {
  const res = await apiFetch<{ token: string; user: UserProfile }>('/api/auth/guest', {
    method: 'POST',
    body: JSON.stringify({ displayName }),
  });
  setStoredToken(res.token);
  saveLocalFallbackUser(res.user);
  return res.user;
}

export async function fetchSessionUser(): Promise<UserProfile | null> {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const res = await apiFetch<{ user: UserProfile }>('/api/auth/me');
    saveLocalFallbackUser(res.user);
    return res.user;
  } catch {
    setStoredToken('');
    return null;
  }
}

export async function logoutAccount(): Promise<void> {
  try {
    await apiFetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // ignore
  }
  setStoredToken('');
  saveLocalFallbackUser(null);
}

export async function persistProgress(patch: Partial<UserProgress>): Promise<UserProfile | null> {
  const token = getStoredToken();
  if (!token) return null;
  const res = await apiFetch<{ user: UserProfile }>('/api/progress', {
    method: 'POST',
    body: JSON.stringify(patch),
  });
  saveLocalFallbackUser(res.user);
  return res.user;
}
