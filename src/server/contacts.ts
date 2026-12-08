// Emergency contact queries and validation shared by the /api/patients/:id/contacts routes.
import type { PoolClient } from 'pg';

export const CONTACT_COLUMNS = `
  id::text AS id,
  patient_id::text AS "patientId",
  full_name AS "fullName",
  phone,
  relationship,
  is_primary AS "isPrimary"`;

export const CONTACT_ORDER = 'ORDER BY is_primary DESC, lower(full_name), id';

export type ContactInput = {
  fullName: string;
  phone: string;
  relationship: string | null;
  isPrimary: boolean;
};

const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Validates a create/update body. Returns the clean input or an error message. */
export function parseContactInput(body: unknown): ContactInput | string {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;

  const fullName = str(b.fullName);
  if (!fullName) return 'Name is required.';
  if (fullName.length > 200) return 'Name must be 200 characters or fewer.';

  const phone = str(b.phone);
  if (!phone) return 'Phone number is required.';
  if (phone.length > 40 || !/^[\d\s()+.\-x]+$/i.test(phone)) return 'Phone number is not valid.';

  const relationship = str(b.relationship) || null;
  if (relationship && relationship.length > 100) return 'Relationship must be 100 characters or fewer.';

  return { fullName, phone, relationship, isPrimary: b.isPrimary === true };
}

export const isId = (value: string) => /^\d{1,18}$/.test(value);

/**
 * Clears the current primary contact for a patient (optionally except one).
 * Run before setting a new primary, in the same transaction: the database allows
 * only one primary per patient and checks it row by row.
 */
export async function clearPrimary(client: PoolClient, patientId: string, exceptId?: string) {
  await client.query(
    'UPDATE emergency_contact SET is_primary = false WHERE patient_id = $1 AND is_primary AND id <> $2',
    [patientId, exceptId ?? '0']
  );
}
