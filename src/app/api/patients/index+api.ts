import { error, json, requireUser } from '@/server/auth';
import { query } from '@/server/db';
import { parsePatientInput, PATIENT_COLUMNS } from '@/server/patients';

/** All patients, ordered by last name then first name. */
export async function GET(request: Request) {
  const auth = await requireUser(request, { permission: 'patients.view' });
  if (auth instanceof Response) return auth;

  const { rows } = await query(
    `SELECT ${PATIENT_COLUMNS} FROM patient
     ORDER BY lower(last_name), lower(first_name), id`
  );
  return json({ patients: rows });
}

/** Create a patient. */
export async function POST(request: Request) {
  const auth = await requireUser(request, { permission: 'patients.create' });
  if (auth instanceof Response) return auth;

  const input = parsePatientInput(await request.json().catch(() => null));
  if (typeof input === 'string') return error(input, 400);

  const { rows } = await query(
    `INSERT INTO patient (first_name, last_name, birthdate, sex, blood_type, phone, email, address, allergies)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING ${PATIENT_COLUMNS}`,
    [input.firstName, input.lastName, input.birthdate, input.sex, input.bloodType, input.phone, input.email, input.address, input.allergies]
  );
  return json({ patient: rows[0] }, 201);
}
