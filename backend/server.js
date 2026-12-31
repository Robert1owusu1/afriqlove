import { env, isProduction } from './config/env.js';
import pool from './config/db.js';
import { createApp } from './app.js';
import { removeOldRecords } from './services/problems.js';
import { usesR2 } from './services/storage.js';
import { migrate, pendingMigrations } from './migrations/index.js';

const start = async () => {
  if (env.RUN_MIGRATIONS) {
    const ran = await migrate();
    if (ran.length) console.log(`Applied migrations: ${ran.join(', ')}`);
  }
  const pending = await pendingMigrations();
  if (pending.length) {
    throw new Error(`Database changes are waiting (${pending.join(', ')}). Back up, then run "npm run migrate".`);
  }

  if (isProduction && !usesR2) console.warn('Photo storage is not set up, so photos cannot be uploaded. Add the R2_ settings.');

  removeOldRecords().catch((error) => console.error(`Could not remove old records: ${error.code ?? error.name}`));

  const server = createApp().listen(env.PORT, () => console.log(`API listening on port ${env.PORT} (${env.NODE_ENV})`));
  const stop = () => server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
};

start().catch((error) => {
  console.error('Could not start:', error.message);
  process.exit(1);
});
