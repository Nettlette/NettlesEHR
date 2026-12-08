// Roles and what each may do. Shared by the API (enforcement) and the app (what to show).
// The server is the source of truth: hiding a button is not access control.
// Kept free of imports so scripts/admin.mjs can use it directly.

export const ROLES = ['admin', 'technician', 'patient'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrator',
  technician: 'Technician',
  patient: 'Patient',
};

export const PERMISSIONS = [
  'users.view', // list all user accounts
  'users.manage', // change roles, disable accounts
  'patients.view', // see any patient's details
  'patients.create', // add new patients
  'patients.edit', // edit patient details
  'records.view', // see any patient's records
  'records.edit', // add or edit records
  'records.view_own', // see only your own records
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const GRANTS: Record<Role, readonly Permission[]> = {
  // Everything.
  admin: PERMISSIONS,
  // Clinical work and patient details, but no account administration.
  technician: ['patients.view', 'patients.create', 'patients.edit', 'records.view', 'records.edit'],
  // Only their own information.
  patient: ['records.view_own'],
};

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

export function permissionsFor(role: Role): readonly Permission[] {
  return GRANTS[role] ?? [];
}

export function can(role: Role | null | undefined, permission: Permission): boolean {
  return !!role && permissionsFor(role).includes(permission);
}
