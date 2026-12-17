import type { ReactNode } from 'react';

const MODULE_PAIRS: [string, string][] = [
  ['Admissions', 'Attendance'],
  ['Fees', 'Exams'],
  ['HR', 'Library'],
  ['Transport', 'Hostel'],
  ['Inventory', 'Compliance'],
  ['Notifications', 'Subjects'],
];

export function AuthShell({
  heading,
  subheading,
  children,
}: {
  heading: string;
  subheading: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-[calc(100vh-57px)] flex-col lg:flex-row">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-(--ink) px-10 py-12 text-(--paper) lg:flex lg:w-[42%]">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-15"
          style={{
            backgroundImage:
              'repeating-linear-gradient(to bottom, transparent, transparent 34px, var(--paper) 34px, var(--paper) 35px)',
          }}
        />
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-14 w-px bg-(--brass)/50" />

        <div className="auth-hero-enter relative">
          <span
            aria-hidden
            className="mb-6 block h-7 w-7 bg-(--brass)"
            style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 30% 100%, 0 70%)' }}
          />
          <h1 className="font-heading text-3xl leading-tight font-semibold">School ERP</h1>
          <p className="mt-3 max-w-[30ch] text-sm text-(--paper)/70">
            One record system for admissions, attendance, fees and exams — the same way in
            every school that runs on it.
          </p>
        </div>

        <nav aria-hidden className="relative">
          <p className="font-heading text-sm text-(--brass)">Everything one campus runs on</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-8 text-sm text-(--paper)/75">
            {MODULE_PAIRS.map(([left, right], i) => (
              <li key={left} className="contents">
                <span className={`border-(--paper)/15 py-2 ${i === 0 ? '' : 'border-t'}`}>{left}</span>
                <span className={`border-(--paper)/15 py-2 ${i === 0 ? '' : 'border-t'}`}>{right}</span>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <h1 className="font-heading text-2xl font-semibold">School ERP</h1>
          </div>
          <h2 className="font-heading text-2xl font-semibold">{heading}</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">{subheading}</p>
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
