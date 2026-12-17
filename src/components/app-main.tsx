'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';

const FULL_BLEED_ROUTES = ['/login', '/register'];

export function AppMain({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (FULL_BLEED_ROUTES.includes(pathname)) {
    return <main className="flex-1">{children}</main>;
  }

  return <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>;
}
