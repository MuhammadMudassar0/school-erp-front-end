const TOKEN_KEY = 'school-erp:accessToken';
const listeners = new Set<() => void>();

// Plain module (no React, no 'use client') so api.ts can read/clear the
// token without a circular dependency on the auth context. The context
// subscribes to the same listener set to stay in sync.

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // ignore (private browsing, blocked storage, etc.)
  }
  listeners.forEach((listener) => listener());
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore
  }
  listeners.forEach((listener) => listener());
}

export function subscribeToken(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}
