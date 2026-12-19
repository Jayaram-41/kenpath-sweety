import dotenv from 'dotenv';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, '../..');
dotenv.config({ path: path.join(rootDir, '.env') });

const { DATABASE_URL } = process.env;

if (!DATABASE_URL) {
  console.error('Missing DATABASE_URL. Copy .env.example to .env and set it.');
  process.exit(1);
}

const { Client } = pg;
const databaseUrl = new URL(DATABASE_URL);
const databaseName = decodeURIComponent(databaseUrl.pathname.replace(/^\//, ''));

if (!databaseName) {
  console.error('DATABASE_URL must include a database name.');
  process.exit(1);
}

const maintenanceUrl = new URL(DATABASE_URL);
maintenanceUrl.pathname = '/postgres';

const schemaSql = await fs.readFile(path.join(scriptDir, '../db/schema.sql'), 'utf8');

const admin = new Client({ connectionString: maintenanceUrl.toString() });
await admin.connect();

let createdDatabase = false;
try {
  await admin.query(`CREATE DATABASE ${quoteIdent(databaseName)}`);
  createdDatabase = true;
} catch (error) {
  if (error.code !== '42P04') {
    await admin.end();
    throw error;
  }
}

await admin.end();

if (createdDatabase) {
  console.log(`Created database ${databaseName}.`);
} else {
  console.log(`Database ${databaseName} already exists.`);
}

const app = new Client({ connectionString: DATABASE_URL });
await app.connect();
await app.query(schemaSql);
await app.end();

console.log(`Applied schema.sql to ${databaseName}.`);

function quoteIdent(name) {
  return `"${name.replaceAll('"', '""')}"`;
}
