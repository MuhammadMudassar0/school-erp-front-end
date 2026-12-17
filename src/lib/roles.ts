import type { UserRole } from './types';

// Mirrors the @Roles() gates on the backend controllers — used only to decide
// what to show in the UI; the API is what actually enforces access.
export const ADMIN_ROLES: UserRole[] = ['SUPER_ADMIN', 'TRUST_ADMIN', 'CAMPUS_ADMIN', 'PRINCIPAL'];
export const STAFF_ROLES: UserRole[] = [...ADMIN_ROLES, 'TEACHER', 'ACCOUNTANT'];
export const SELF_SERVICE_ROLES: UserRole[] = ['STUDENT', 'PARENT'];

export function isAdmin(role: UserRole): boolean {
  return ADMIN_ROLES.includes(role);
}

export function isStaff(role: UserRole): boolean {
  return STAFF_ROLES.includes(role);
}

export function isSelfService(role: UserRole): boolean {
  return SELF_SERVICE_ROLES.includes(role);
}

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  TRUST_ADMIN: 'Trust Admin',
  CAMPUS_ADMIN: 'Campus Admin',
  PRINCIPAL: 'Principal',
  TEACHER: 'Teacher',
  ACCOUNTANT: 'Accountant',
  PARENT: 'Parent',
  STUDENT: 'Student',
};
