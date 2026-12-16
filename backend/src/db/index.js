import { config } from '../config.js';
import { createSqliteDb } from './sqlite.js';
import { createMssqlDb } from './mssql.js';

// The rest of the app only uses this object. Switch provider via DB_PROVIDER.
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
  db = config.dbProvider === 'azure'
    ? await createMssqlDb(config.azureSql)
    : await createSqliteDb({ file: config.local.sqliteFile });
  await ensureSchema();
  return db;
}
