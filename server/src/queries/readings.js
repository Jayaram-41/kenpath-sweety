import { query } from '../db.js';

const SLOT_ORDER = `CASE slot
  WHEN 'morning' THEN 1
  WHEN 'after_breakfast' THEN 2
  WHEN 'after_lunch' THEN 3
  WHEN 'after_dinner' THEN 4
END`;

const READING_COLUMNS = `id, slot, value, reading_date::text`;

export async function listForDay(userId, date) {
  const result = await query(
    `SELECT ${READING_COLUMNS}
     FROM readings
     WHERE user_id = $1 AND reading_date = $2
     ORDER BY ${SLOT_ORDER}`,
    [userId, date],
  );
  return result.rows;
}

export async function findById(userId, id) {
  const result = await query(
    `SELECT ${READING_COLUMNS}
     FROM readings
     WHERE user_id = $1 AND id = $2`,
    [userId, id],
  );
  return result.rows[0] ?? null;
}

export async function insert(userId, { date, slot, value }) {
  const result = await query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4)
     RETURNING ${READING_COLUMNS}`,
    [userId, date, slot, value],
  );
  return result.rows[0];
}

export async function update(userId, id, { date, slot, value }) {
  const result = await query(
    `UPDATE readings
     SET reading_date = $3,
         slot = $4,
         value = $5,
         updated_at = now()
     WHERE user_id = $1 AND id = $2
     RETURNING ${READING_COLUMNS}`,
    [userId, id, date, slot, value],
  );
  return result.rows[0] ?? null;
}

export async function remove(userId, id) {
  const result = await query(
    `DELETE FROM readings
     WHERE user_id = $1 AND id = $2`,
    [userId, id],
  );
  return result.rowCount;
}

export async function countForDay(userId, date) {
  const result = await query(
    `SELECT COUNT(*)::int AS count
     FROM readings
     WHERE user_id = $1 AND reading_date = $2`,
    [userId, date],
  );
  return result.rows[0].count;
}

export async function existsForSlot(userId, date, slot, excludeId) {
  const result = await query(
    `SELECT EXISTS(
       SELECT 1
       FROM readings
       WHERE user_id = $1
         AND reading_date = $2
         AND slot = $3
         AND ($4::integer IS NULL OR id <> $4)
     ) AS present`,
    [userId, date, slot, excludeId ?? null],
  );
  return result.rows[0].present;
}
