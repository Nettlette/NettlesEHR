export const SEXES = ['male', 'female'] as const;
export type Sex = (typeof SEXES)[number];

export const BLOOD_TYPES = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodType = (typeof BLOOD_TYPES)[number];

export type Patient = {
  id: string;
  mrn: string;
  firstName: string;
  lastName: string;
  birthdate: string; // YYYY-MM-DD
  age: number;
  sex: Sex;
  bloodType: BloodType | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  allergies: string[];
};

export const fullName = (p: Pick<Patient, 'firstName' | 'lastName'>) => `${p.firstName} ${p.lastName}`;

export const sexLabel = (sex: Sex) => (sex === 'male' ? 'Male' : 'Female');

export const ageLabel = (age: number) => `${age} ${age === 1 ? 'yr' : 'yrs'}`;

/** 'YYYY-MM-DD' -> e.g. 'Apr 12, 1990', without timezone shifts. */
export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

/** Fields sent when creating a patient. */
export type NewPatient = {
  firstName: string;
  lastName: string;
  birthdate: string; // YYYY-MM-DD
  sex: Sex | '';
  bloodType: BloodType | null;
  phone: string;
  email: string;
  address: string;
  allergies: string[];
};

/** Splits "penicillin, latex" into a trimmed, de-duplicated list. */
export function parseAllergies(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split(/[,\n;]/)
    .map((a) => a.trim())
    .filter((a) => a && !seen.has(a.toLowerCase()) && seen.add(a.toLowerCase()));
}

/** True if 'YYYY-MM-DD' is a real calendar date. */
export function isValidDate(value: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

/** Today as 'YYYY-MM-DD' in local time. */
export function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
