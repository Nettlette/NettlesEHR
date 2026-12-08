// Patient queries shared by the /api/patients routes.
import {
  BLOOD_TYPES,
  isValidDate,
  parseAllergies,
  SEXES,
  todayIso,
  type BloodType,
  type Sex,
} from '@/lib/patients';

/** Columns returned to the app. Dates go out as 'YYYY-MM-DD' text to avoid timezone shifts. */
export const PATIENT_COLUMNS = `
  id::text AS id,
  mrn,
  first_name AS "firstName",
  last_name AS "lastName",
  to_char(birthdate, 'YYYY-MM-DD') AS birthdate,
  date_part('year', age(current_date, birthdate))::int AS age,
  sex,
  blood_type AS "bloodType",
  phone,
  email,
  address,
  allergies`;

export type PatientInput = {
  firstName: string;
  lastName: string;
  birthdate: string;
  sex: Sex;
  bloodType: BloodType | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  allergies: string[];
};

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const optional = (v: unknown) => str(v) || null;

/** Validates a create-patient request body. Returns the clean input or an error message. */
export function parsePatientInput(body: unknown): PatientInput | string {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

  const firstName = str(b.firstName);
  const lastName = str(b.lastName);
  if (!firstName || !lastName) return 'First and last name are required.';
  if (firstName.length > 100 || lastName.length > 100) return 'Names must be 100 characters or fewer.';

  const birthdate = str(b.birthdate);
  if (!isValidDate(birthdate)) return 'Birthdate must be a valid date (YYYY-MM-DD).';
  if (birthdate > todayIso()) return "Birthdate can't be in the future.";
  if (birthdate < '1900-01-01') return 'Birthdate must be after 1900.';

  const sex = str(b.sex);
  if (!(SEXES as readonly string[]).includes(sex)) return 'Sex must be male or female.';

  const bloodType = optional(b.bloodType);
  if (bloodType !== null && !(BLOOD_TYPES as readonly string[]).includes(bloodType)) return 'Unknown blood type.';

  const phone = optional(b.phone);
  if (phone && (phone.length > 40 || !/^[\d\s()+.\-x]+$/i.test(phone))) return 'Phone number is not valid.';

  const email = optional(b.email);
  if (email && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) return 'Email address is not valid.';

  const address = optional(b.address);
  if (address && address.length > 500) return 'Address must be 500 characters or fewer.';

  if (b.allergies !== undefined && !Array.isArray(b.allergies)) return 'Allergies must be a list.';
  const allergies = parseAllergies(((b.allergies as unknown[]) ?? []).filter((a) => typeof a === 'string').join('\n'));
  if (allergies.length > 50 || allergies.some((a) => a.length > 100)) return 'Too many or too long allergy entries.';

  return { firstName, lastName, birthdate, sex: sex as Sex, bloodType: bloodType as BloodType | null, phone, email, address, allergies };
}
