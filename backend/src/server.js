import { config, assertConfig } from './config.js';
import { initDb } from './db/index.js';
import { initStorage } from './storage/index.js';
import { seed } from './seed.js';
import { createApp } from './app.js';

assertConfig();

let ready = false;
let dbReady = false;
let storageReady = false;
let initPromise = null;
let lastError = null;

function ensureReady() {
  if (ready) return Promise.resolve();
  if (!initPromise) {
    lastError = null;
    initPromise = (async () => {
      if (!dbReady) {
        const db = await initDb();
        dbReady = true;
        console.log(`  database : ${db.label}`);
      }
      if (!storageReady) {
        const storage = await initStorage();
        storageReady = true;
        console.log(`  storage  : ${storage.label}`);
      }
      await seed();
      ready = true;
    })().catch((err) => {
      initPromise = null;
      lastError = err;
      console.error('[startup] initialization failed:', err);
      throw err;
    });
  }
  return initPromise;
}

const getInitState = () => ({ ready, dbReady, storageReady, error: lastError });

const app = createApp({ ensureReady, getInitState });
// Bind the HTTP port immediately so Azure App Service Free (F1) does not 503 while SQL/Blob wakes up.
app.listen(config.port, () => {
  console.log(`QC/QA API listening on http://localhost:${config.port}`);
  ensureReady().catch(() => {});
});
