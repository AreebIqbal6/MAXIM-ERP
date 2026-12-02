import { Pool } from '@neondatabase/serverless';
import { drizzle, type NeonDatabase } from 'drizzle-orm/neon-serverless';
import * as schema from './schema';

export type ErpDatabase = NeonDatabase<typeof schema>;

let cachedPool: Pool | null = null;
let cachedDb: ErpDatabase | null = null;

/**
 * Checks whether Neon Serverless Postgres is configured in runtime environment.
 */
export function isDatabaseConfigured(): boolean {
  return typeof process !== 'undefined' && Boolean(process.env?.DATABASE_URL);
}

/**
 * Lazily returns a singleton Drizzle instance backed by @neondatabase/serverless Pool
 * so full ACID Postgres transactions (db.transaction) work without crashing unconfigured builds.
 */
export function getDb(): ErpDatabase | null {
  const url = typeof process !== 'undefined' ? process.env?.DATABASE_URL : undefined;
  if (!url) return null;

  if (!cachedDb) {
    cachedPool = new Pool({ connectionString: url });
    cachedDb = drizzle(cachedPool, { schema });
  }
  return cachedDb;
}
