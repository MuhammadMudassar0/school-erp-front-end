'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { cn } from '@/lib/utils';

const LINKS = [
  { href: '/', label: 'Dashboard' },
  { href: '/admissions', label: 'Admissions' },
  { href: '/students', label: 'Students' },
  { href: '/attendance', label: 'Attendance' },
  { href: '/fees', label: 'Fees' },
  { href: '/exams', label: 'Exams' },
  { href: '/notifications', label: 'Notifications' },
];

export function AppHeader() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  if (!user) {
    return (
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl items-center px-4 py-3">
          <span className="font-semibold">School ERP</span>
        </div>
      </header>
    );
  }

  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <nav className="flex items-center gap-4">
          <span className="font-semibold">School ERP</span>
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'text-sm text-muted-foreground hover:text-foreground',
                pathname === link.href && 'text-foreground font-medium',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            {user.email} ({user.role})
          </span>
          <Button variant="outline" size="sm" onClick={logout}>
            Log out
          </Button>
        </div>
      </div>
    </header>
  );
}
