import { readFile } from 'node:fs/promises';
import pg from 'pg';

// Connection settings come from the standard PGHOST, PGUSER, ... variables.
export const pool = new pg.Pool({
  connectionTimeoutMillis: 3000,
  query_timeout: 5000,
});

export async function createSchema(): Promise<void> {
  const sql = await readFile(new URL('../schema.sql', import.meta.url), 'utf8');
  await pool.query(sql);
}
