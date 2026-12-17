import { config } from '../config.js';
import { createMssqlDb } from './mssql.js';

// The rest of the app only uses this object (Azure SQL Database).
export let db;

/**
 * Ensure required database tables exist before querying (creates them if `users` is missing).
 */
export async function ensureSchema() {
  if (!(await db.hasTable('users'))) {
    console.log(`[db] table "users" not found in ${db.label} — creating database tables...`);
  }
  await db.migrate();
  if (!(await db.hasTable('users'))) {
    throw new Error(`Database schema check failed: table "users" does not exist in ${db.label}`);
  }
}

export async function initDb() {
  db = await createMssqlDb(config.azureSql);
  await ensureSchema();
  return db;
}
