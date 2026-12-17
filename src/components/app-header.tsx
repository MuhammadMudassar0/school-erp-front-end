'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/lib/auth-context';
import { ADMIN_ROLES, ROLE_LABELS, STAFF_ROLES } from '@/lib/roles';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/lib/types';

interface NavLink {
  href: string;
  label: string;
  // Omit to show to every signed-in role.
  roles?: UserRole[];
}

const LINKS: NavLink[] = [
  { href: '/', label: 'Dashboard' },
  { href: '/admissions', label: 'Admissions', roles: STAFF_ROLES },
  { href: '/students', label: 'Students', roles: STAFF_ROLES },
  { href: '/attendance', label: 'Attendance' },
  { href: '/fees', label: 'Fees' },
  { href: '/exams', label: 'Exams' },
  { href: '/notifications', label: 'Notifications', roles: STAFF_ROLES },
  { href: '/subjects', label: 'Subjects', roles: ADMIN_ROLES },
  { href: '/hr', label: 'HR', roles: ADMIN_ROLES },
  { href: '/library', label: 'Library' },
  { href: '/transport', label: 'Transport' },
  { href: '/hostel', label: 'Hostel' },
  { href: '/inventory', label: 'Inventory', roles: ADMIN_ROLES },
  { href: '/compliance', label: 'Compliance', roles: ADMIN_ROLES },
];

export function AppHeader() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  if (!user) {
    return (
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl items-center px-4 py-3">
          <span className="font-heading text-lg font-semibold">School ERP</span>
        </div>
      </header>
    );
  }

  const links = LINKS.filter((link) => !link.roles || link.roles.includes(user.role));

  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3">
        <nav className="flex flex-wrap items-center gap-5">
          <span className="font-heading text-lg font-semibold">School ERP</span>
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                'border-b-2 border-transparent pb-0.5 text-sm text-muted-foreground hover:text-foreground',
                pathname === link.href && 'border-(--brass) font-medium text-foreground',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <span className="text-xs text-muted-foreground">
            {user.email} ({ROLE_LABELS[user.role]})
          </span>
          <Button variant="outline" size="sm" onClick={logout}>
            Log out
          </Button>
        </div>
      </div>
    </header>
  );
}
