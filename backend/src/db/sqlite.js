// Local development database (SQLite via Node's built-in node:sqlite).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const norm = (params) => params.map((p) => (p === undefined ? null : p));
const plain = (row) => (row ? { ...row } : undefined);

export async function createSqliteDb({ file }) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const raw = new DatabaseSync(file);
  // Azure Files / SMB mounts do not always support WAL locking; fall back to DELETE mode if needed.
  try {
    raw.exec('PRAGMA journal_mode = WAL;');
  } catch {
    raw.exec('PRAGMA journal_mode = DELETE;');
  }
  raw.exec('PRAGMA foreign_keys = ON;');

  return {
    provider: 'local',
    label: `SQLite (${path.basename(file)})`,
    async all(sql, params = []) {
      return raw.prepare(sql).all(...norm(params)).map(plain);
    },
    async get(sql, params = []) {
      return plain(raw.prepare(sql).get(...norm(params)));
    },
    async run(sql, params = []) {
      const r = raw.prepare(sql).run(...norm(params));
      return { changes: Number(r.changes) };
    },
    // Execute several statements atomically.
    async batch(statements) {
      raw.exec('BEGIN');
      try {
        for (const s of statements) raw.prepare(s.sql).run(...norm(s.params || []));
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
    // Dialect helper: append pagination to an ORDER BY query.
    paginate(sql, params, limit, offset) {
      return { sql: `${sql} LIMIT ? OFFSET ?`, params: [...params, limit, offset] };
    },
    isUniqueViolation(e) {
      return /UNIQUE constraint failed/i.test(e?.message || '');
    },
    async hasTable(name) {
      return !!raw.prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = ?").get(name);
    },
    async migrate() {
      raw.exec(fs.readFileSync(path.join(__dirname, 'schema.sqlite.sql'), 'utf8'));
    },
  };
}
