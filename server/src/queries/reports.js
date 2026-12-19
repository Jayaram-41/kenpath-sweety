import { query } from '../db.js';
import { SLOTS } from '../validation/readingRules.js';

const SLOT_ORDER = `CASE slot ${SLOTS.map((slot, index) => `WHEN '${slot.key}' THEN ${index + 1}`).join(' ')} END`;

function isoDate(year, monthIndex, day) {
  const month = String(monthIndex + 1).padStart(2, '0');
  const date = String(day).padStart(2, '0');
  return `${year}-${month}-${date}`;
}

export function rangeBounds(range, date) {
  const year = Number(date.slice(0, 4));
  const monthIndex = Number(date.slice(5, 7)) - 1;

  if (range === 'daily') {
    return { from: date, to: date };
  }

  if (range === 'mtd') {
    return { from: isoDate(year, monthIndex, 1), to: date };
  }

  const previous = new Date(year, monthIndex, 1);
  previous.setMonth(previous.getMonth() - 1);
  const previousYear = previous.getFullYear();
  const previousMonth = previous.getMonth();
  const lastDay = new Date(previousYear, previousMonth + 1, 0).getDate();

  return {
    from: isoDate(previousYear, previousMonth, 1),
    to: isoDate(previousYear, previousMonth, lastDay),
  };
}

export async function summarize(userId, from, to) {
  const result = await query(
    `SELECT
       COUNT(*)::int AS count,
       MIN(value)::int AS lowest,
       MAX(value)::int AS highest,
       round(avg(value)::numeric, 1)::float8 AS average
     FROM readings
     WHERE user_id = $1
       AND reading_date >= $2
       AND reading_date <= $3`,
    [userId, from, to],
  );
  return result.rows[0];
}

export async function listDaily(userId, date) {
  const result = await query(
    `SELECT id, slot, value
     FROM readings
     WHERE user_id = $1 AND reading_date = $2
     ORDER BY ${SLOT_ORDER}`,
    [userId, date],
  );
  return result.rows;
}
