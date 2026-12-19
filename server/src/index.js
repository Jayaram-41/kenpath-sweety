import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { app } from './app.js';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(rootDir, '.env') });

const { DATABASE_URL, JWT_SECRET, PORT } = process.env;

if (!DATABASE_URL) {
  console.error('Missing DATABASE_URL. Copy .env.example to .env and set it.');
  process.exit(1);
}

if (!JWT_SECRET) {
  console.error('Missing JWT_SECRET. Copy .env.example to .env and set it.');
  process.exit(1);
}

const port = Number(PORT) || 4000;

app.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
