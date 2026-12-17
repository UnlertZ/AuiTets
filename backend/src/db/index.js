import { config } from '../config.js';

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
  if (config.dbProvider === 'azure') {
    const { createMssqlDb } = await import('./mssql.js');
    db = await createMssqlDb(config.azureSql);
  } else {
    // Dynamic import so DB_PROVIDER=azure works on Node < 22.5 without loading node:sqlite.
    const { createSqliteDb } = await import('./sqlite.js');
    db = await createSqliteDb({ file: config.local.sqliteFile });
  }
  await ensureSchema();
  return db;
}
