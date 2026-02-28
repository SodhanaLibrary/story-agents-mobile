import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_STORAGE_KEY = 'epic_woven_user';

export const API_BASE_URL = __DEV__
  ? 'http://10.0.2.2:3001'
  : 'https://www.epicwoven.com';

let cachedUserId: number | null = null;
let authFailureHandler: (() => void) | null = null;

export function setAuthFailureHandler(handler: (() => void) | null): void {
  authFailureHandler = handler;
}

export async function initializeAuth(): Promise<void> {
  try {
    const stored = await AsyncStorage.getItem(AUTH_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      const id = typeof parsed === 'number' ? parsed : parsed?.id ?? parsed?.userId ?? null;
      cachedUserId = id != null ? Number(id) : null;
    } else {
      cachedUserId = null;
    }
  } catch {
    cachedUserId = null;
  }
}

export function getUserId(): number | null {
  return cachedUserId;
}

export async function setUserId(userId: number | null): Promise<void> {
  cachedUserId = userId;
  if (userId != null) {
    await AsyncStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(userId));
  } else {
    await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
  }
}

export async function clearUserId(): Promise<void> {
  cachedUserId = null;
  await AsyncStorage.removeItem(AUTH_STORAGE_KEY);
}

type RequestOptions = RequestInit & { params?: Record<string, string> };

async function buildUrl(path: string, params?: Record<string, string>): Promise<string> {
  const base = path.startsWith('http') ? path : `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
  if (!params || Object.keys(params).length === 0) return base;
  const search = new URLSearchParams(params).toString();
  return `${base}${base.includes('?') ? '&' : '?'}${search}`;
}

export async function fetchWithAuth(path: string, options: RequestOptions = {}): Promise<Response> {
  const { params, ...init } = options;
  const url = await buildUrl(path, params);
  const userId = getUserId();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };
  if (userId != null) {
    headers['X-User-Id'] = String(userId);
  }
  const res = await fetch(url, { ...init, headers });
  if (res.status === 401 && authFailureHandler) {
    authFailureHandler();
  }
  return res;
}

export async function fetchNoAuth(path: string, options: RequestOptions = {}): Promise<Response> {
  const { params, ...init } = options;
  const url = await buildUrl(path, params);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string>),
  };
  return fetch(url, { ...init, headers });
}

async function handleResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  if (!res.ok) {
    let msg = res.statusText;
    try {
      const json = text ? JSON.parse(text) : {};
      msg = json.message ?? json.error ?? msg;
    } catch {
      if (text) msg = text;
    }
    throw new Error(msg);
  }
  if (!text) return undefined as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}

const api = {
  async get<T>(path: string, params?: Record<string, string>): Promise<T> {
    const res = await fetchWithAuth(path, { method: 'GET', params });
    return handleResponse<T>(res);
  },
  async post<T>(path: string, body?: unknown, params?: Record<string, string>): Promise<T> {
    const res = await fetchWithAuth(path, {
      method: 'POST',
      body: body != null ? JSON.stringify(body) : undefined,
      params,
    });
    return handleResponse<T>(res);
  },
  async put<T>(path: string, body?: unknown, params?: Record<string, string>): Promise<T> {
    const res = await fetchWithAuth(path, {
      method: 'PUT',
      body: body != null ? JSON.stringify(body) : undefined,
      params,
    });
    return handleResponse<T>(res);
  },
  async patch<T>(path: string, body?: unknown, params?: Record<string, string>): Promise<T> {
    const res = await fetchWithAuth(path, {
      method: 'PATCH',
      body: body != null ? JSON.stringify(body) : undefined,
      params,
    });
    return handleResponse<T>(res);
  },
  async del<T>(path: string, params?: Record<string, string>): Promise<T> {
    const res = await fetchWithAuth(path, { method: 'DELETE', params });
    return handleResponse<T>(res);
  },
};

export default api;
