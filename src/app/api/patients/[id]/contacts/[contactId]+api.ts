import { error, json, requireUser } from '@/server/auth';
import { CONTACT_COLUMNS, CONTACT_ORDER, clearPrimary, isId, parseContactInput } from '@/server/contacts';
import { pool, query } from '@/server/db';

const notFound = () => error('Contact not found.', 404);

/** One emergency contact. */
export async function GET(request: Request, { id, contactId }: Record<string, string>) {
  const auth = await requireUser(request, { permission: 'patients.view' });
  if (auth instanceof Response) return auth;
  if (!isId(id) || !isId(contactId)) return notFound();

  const { rows } = await query(`SELECT ${CONTACT_COLUMNS} FROM emergency_contact WHERE id = $1 AND patient_id = $2`, [
    contactId,
    id,
  ]);
  return rows[0] ? json({ contact: rows[0] }) : notFound();
}

/**
 * Update an emergency contact. Setting isPrimary moves "primary" to this contact.
 * The primary contact can't be un-set directly; make another contact primary instead.
 */
export async function PUT(request: Request, { id, contactId }: Record<string, string>) {
  const auth = await requireUser(request, { permission: 'patients.edit' });
  if (auth instanceof Response) return auth;
  if (!isId(id) || !isId(contactId)) return notFound();

  const input = parseContactInput(await request.json().catch(() => null));
  if (typeof input === 'string') return error(input, 400);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows: current } = await client.query(
      'SELECT is_primary FROM emergency_contact WHERE id = $1 AND patient_id = $2 FOR UPDATE',
      [contactId, id]
    );
    if (!current[0]) {
      await client.query('ROLLBACK');
      return notFound();
    }
    if (current[0].is_primary && !input.isPrimary) {
      await client.query('ROLLBACK');
      return error('To change the primary contact, make another contact primary.', 400);
    }
    if (input.isPrimary) await clearPrimary(client, id, contactId);

    const { rows } = await client.query(
      `UPDATE emergency_contact SET full_name = $3, phone = $4, relationship = $5, is_primary = $6
       WHERE id = $1 AND patient_id = $2 RETURNING ${CONTACT_COLUMNS}`,
      [contactId, id, input.fullName, input.phone, input.relationship, input.isPrimary]
    );
    await client.query('COMMIT');
    return json({ contact: rows[0] });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}

/**
 * Delete an emergency contact. If it was the primary, the next contact in list
 * order (alphabetical) becomes primary, so a patient with contacts always has one.
 */
export async function DELETE(request: Request, { id, contactId }: Record<string, string>) {
  const auth = await requireUser(request, { permission: 'patients.edit' });
  if (auth instanceof Response) return auth;
  if (!isId(id) || !isId(contactId)) return notFound();

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Lock the patient so a concurrent add/delete can't leave two or zero primaries.
    await client.query('SELECT 1 FROM patient WHERE id = $1 FOR UPDATE', [id]);
    const { rows: deleted } = await client.query(
      'DELETE FROM emergency_contact WHERE id = $1 AND patient_id = $2 RETURNING is_primary',
      [contactId, id]
    );
    if (!deleted[0]) {
      await client.query('ROLLBACK');
      return notFound();
    }
    if (deleted[0].is_primary) {
      await client.query(
        `UPDATE emergency_contact SET is_primary = true
         WHERE id = (SELECT id FROM emergency_contact WHERE patient_id = $1 ${CONTACT_ORDER} LIMIT 1)`,
        [id]
      );
    }
    await client.query('COMMIT');
    return json({ ok: true });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
