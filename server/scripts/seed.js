import bcrypt from 'bcrypt';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, query } from '../src/db.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(rootDir, '.env') });

const DEMO_NAME = 'Demo User';
const DEMO_EMAIL = 'demo@sweety.test';
const DEMO_PASSWORD = 'Demo1234!';

const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

const inserted = await query(
  `INSERT INTO users (name, email, password_hash)
   VALUES ($1, $2, $3)
   ON CONFLICT (email) DO NOTHING
   RETURNING id`,
  [DEMO_NAME, DEMO_EMAIL, passwordHash],
);

const userId = inserted.rows[0]
  ? inserted.rows[0].id
  : (await query('SELECT id FROM users WHERE email = $1', [DEMO_EMAIL])).rows[0].id;

const today = new Date();
const yesterday = addDays(today, -1);
const dayBefore = addDays(today, -2);

const readings = [
  [userId, toIsoDate(dayBefore), 'morning', 90],
  [userId, toIsoDate(dayBefore), 'after_breakfast', 148],
  [userId, toIsoDate(dayBefore), 'after_lunch', 136],
  [userId, toIsoDate(dayBefore), 'after_dinner', 112],
  [userId, toIsoDate(yesterday), 'morning', 86],
  [userId, toIsoDate(yesterday), 'after_breakfast', 155],
  [userId, toIsoDate(yesterday), 'after_lunch', 141],
  [userId, toIsoDate(yesterday), 'after_dinner', 118],
  [userId, toIsoDate(today), 'morning', 94],
  [userId, toIsoDate(today), 'after_breakfast', 129],
];

for (const [id, readingDate, slot, value] of readings) {
  await query(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, reading_date, slot) DO NOTHING`,
    [id, readingDate, slot, value],
  );
}

await pool.end();

console.log('Demo account');
console.log(`  email:    ${DEMO_EMAIL}`);
console.log(`  password: ${DEMO_PASSWORD}`);

function addDays(date, amount) {
  const next = new Date(date);
  next.setDate(next.getDate() + amount);
  return next;
}

function toIsoDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
