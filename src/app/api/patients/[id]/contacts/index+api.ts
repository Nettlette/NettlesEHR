import { error, json, requireUser } from '@/server/auth';
import { CONTACT_COLUMNS, CONTACT_ORDER, clearPrimary, isId, parseContactInput } from '@/server/contacts';
import { pool, query } from '@/server/db';

/** A patient's emergency contacts, primary first. */
export async function GET(request: Request, { id }: Record<string, string>) {
  const auth = await requireUser(request, { permission: 'patients.view' });
  if (auth instanceof Response) return auth;
  if (!isId(id)) return error('Patient not found.', 404);

  const { rows } = await query(`SELECT ${CONTACT_COLUMNS} FROM emergency_contact WHERE patient_id = $1 ${CONTACT_ORDER}`, [id]);
  return json({ contacts: rows });
}

/** Add an emergency contact. The patient's first contact is always primary. */
export async function POST(request: Request, { id }: Record<string, string>) {
  const auth = await requireUser(request, { permission: 'patients.edit' });
  if (auth instanceof Response) return auth;
  if (!isId(id)) return error('Patient not found.', 404);

  const input = parseContactInput(await request.json().catch(() => null));
  if (typeof input === 'string') return error(input, 400);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Lock the patient row so concurrent adds agree on "first contact".
    const patient = await client.query('SELECT id FROM patient WHERE id = $1 FOR UPDATE', [id]);
    if (!patient.rows[0]) {
      await client.query('ROLLBACK');
      return error('Patient not found.', 404);
    }
    const { rows: existing } = await client.query('SELECT 1 FROM emergency_contact WHERE patient_id = $1 LIMIT 1', [id]);
    const isPrimary = input.isPrimary || existing.length === 0;
    if (isPrimary) await clearPrimary(client, id);

    const { rows } = await client.query(
      `INSERT INTO emergency_contact (patient_id, full_name, phone, relationship, is_primary)
       VALUES ($1, $2, $3, $4, $5) RETURNING ${CONTACT_COLUMNS}`,
      [id, input.fullName, input.phone, input.relationship, isPrimary]
    );
    await client.query('COMMIT');
    return json({ contact: rows[0] }, 201);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
