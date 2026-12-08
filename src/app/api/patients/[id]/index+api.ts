import { error, json, requireUser } from '@/server/auth';
import { query } from '@/server/db';
import { parsePatientInput, PATIENT_COLUMNS } from '@/server/patients';

/** One patient by id. */
export async function GET(request: Request, { id }: Record<string, string>) {
  const auth = await requireUser(request, { permission: 'patients.view' });
  if (auth instanceof Response) return auth;
  if (!/^\d{1,18}$/.test(id)) return error('Patient not found.', 404);

  const { rows } = await query(`SELECT ${PATIENT_COLUMNS} FROM patient WHERE id = $1`, [id]);
  if (!rows[0]) return error('Patient not found.', 404);
  return json({ patient: rows[0] });
}

/** Update a patient (replaces all editable fields). */
export async function PUT(request: Request, { id }: Record<string, string>) {
  const auth = await requireUser(request, { permission: 'patients.edit' });
  if (auth instanceof Response) return auth;
  if (!/^\d{1,18}$/.test(id)) return error('Patient not found.', 404);

  const input = parsePatientInput(await request.json().catch(() => null));
  if (typeof input === 'string') return error(input, 400);

  const { rows } = await query(
    `UPDATE patient SET first_name = $2, last_name = $3, birthdate = $4, sex = $5, blood_type = $6,
       phone = $7, email = $8, address = $9, allergies = $10
     WHERE id = $1
     RETURNING ${PATIENT_COLUMNS}`,
    [id, input.firstName, input.lastName, input.birthdate, input.sex, input.bloodType, input.phone, input.email, input.address, input.allergies]
  );
  if (!rows[0]) return error('Patient not found.', 404);
  return json({ patient: rows[0] });
}
