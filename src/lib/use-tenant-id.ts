'use client';

import { useCallback, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'school-erp:tenantId';
const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function getServerSnapshot() {
  return '';
}

// No auth yet, so the tenant is whatever the operator types in — this is a
// stand-in for a real auth-derived tenant scope, not a security boundary.
export function useTenantId() {
  const tenantId = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setTenantId = useCallback((value: string) => {
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // ignore (private browsing, blocked storage, etc.)
    }
    listeners.forEach((listener) => listener());
  }, []);

  return { tenantId, setTenantId };
}
