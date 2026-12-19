import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import pg from 'pg';
import request from 'supertest';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, '../..');
dotenv.config({ path: path.join(rootDir, '.env') });

const developmentDatabaseUrl = process.env.DATABASE_URL;
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

let app;

function assertSafeTestDatabase() {
  if (!testDatabaseUrl) {
    throw new Error('TEST_DATABASE_URL must be set to run tests.');
  }
  if (!developmentDatabaseUrl) {
    throw new Error('DATABASE_URL must be set.');
  }
  if (testDatabaseUrl === developmentDatabaseUrl) {
    throw new Error(
      'TEST_DATABASE_URL must differ from DATABASE_URL so tests never touch the development database.',
    );
  }
}

function quoteIdent(name) {
  return `"${name.replaceAll('"', '""')}"`;
}

async function ensureTestDatabase() {
  const url = new URL(testDatabaseUrl);
  const databaseName = decodeURIComponent(url.pathname.replace(/^\//, ''));
  if (!databaseName) {
    throw new Error('TEST_DATABASE_URL must include a database name.');
  }

  const maintenanceUrl = new URL(testDatabaseUrl);
  maintenanceUrl.pathname = '/postgres';

  const admin = new pg.Client({ connectionString: maintenanceUrl.toString() });
  await admin.connect();
  try {
    await admin.query(`CREATE DATABASE ${quoteIdent(databaseName)}`);
  } catch (error) {
    if (error.code !== '42P04') {
      throw error;
    }
  } finally {
    await admin.end();
  }
}

async function loadApp() {
  process.env.DATABASE_URL = testDatabaseUrl;
  if (!app) {
    ({ app } = await import('../src/app.js'));
  }
  return app;
}

export async function resetDatabase() {
  assertSafeTestDatabase();
  process.env.DATABASE_URL = testDatabaseUrl;
  await ensureTestDatabase();

  const schemaSql = await fs.readFile(path.join(scriptDir, '../db/schema.sql'), 'utf8');
  const client = new pg.Client({ connectionString: testDatabaseUrl });
  await client.connect();
  try {
    await client.query(`
      SELECT pg_terminate_backend(pid)
      FROM pg_stat_activity
      WHERE datname = current_database()
        AND pid <> pg_backend_pid()
    `);
    await client.query('DROP SCHEMA public CASCADE');
    await client.query('CREATE SCHEMA public');
    await client.query('GRANT ALL ON SCHEMA public TO PUBLIC');
    await client.query(schemaSql);
  } finally {
    await client.end();
  }

  await loadApp();
}

export async function truncateTables() {
  assertSafeTestDatabase();
  const { pool } = await import('../src/db.js');
  await pool.query('TRUNCATE readings, users RESTART IDENTITY CASCADE');
}

export async function makeAgent() {
  assertSafeTestDatabase();
  const testApp = await loadApp();
  return request.agent(testApp);
}

export async function registerUser(agent, overrides = {}) {
  const body = {
    name: 'Test User',
    email: `user-${Date.now()}-${Math.random().toString(16).slice(2)}@sweety.test`,
    password: 'password12',
    ...overrides,
  };
  const response = await agent.post('/api/auth/register').send(body);
  if (response.status !== 201) {
    throw new Error(`registerUser failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return response.body.user;
}

export function isoFromDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function todayISO() {
  return isoFromDate(new Date());
}
