import 'dotenv/config';
import fs from 'node:fs/promises';
import pg from 'pg';

const { Client } = pg;

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL is required');
}

const client = new Client({ connectionString: process.env.DATABASE_URL });

try {
  await client.connect();
  const schema = await fs.readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  const seed = await fs.readFile(new URL('./seed.sql', import.meta.url), 'utf8');
  await client.query(schema);
  await client.query(seed);
  console.log('Database schema and seed data installed');
} finally {
  await client.end();
}
