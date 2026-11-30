'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTenantId } from '@/lib/use-tenant-id';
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
  const { tenantId, setTenantId } = useTenantId();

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
        <div className="flex items-center gap-2">
          <Label htmlFor="tenant-id" className="text-xs text-muted-foreground">
            Tenant ID
          </Label>
          <Input
            id="tenant-id"
            value={tenantId}
            onChange={(e) => setTenantId(e.target.value)}
            placeholder="test-tenant-1"
            className="h-8 w-48"
          />
        </div>
      </div>
    </header>
  );
}
