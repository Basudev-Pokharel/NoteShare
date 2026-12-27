import postgres from 'postgres';
import 'dotenv/config';

const url = process.env.DATABASE_URL;
const hasParts = Boolean(process.env.DB_HOST && process.env.DB_DATABASE);

if (!url && !hasParts) {
  throw new Error('Set DATABASE_URL, or DB_HOST + DB_DATABASE (+ DB_PORT, DB_USERNAME, DB_PASSWORD)');
}

// DATABASE_URL wins (Neon, Supabase, etc.); otherwise build from DB_* parts (local Postgres)
export const sql = url
  ? postgres(url, { max: 10 })
  : postgres({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 5432,
      database: process.env.DB_DATABASE,
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      max: 10,
    });
