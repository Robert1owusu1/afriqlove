// Versioned schema migrations. Each runs once and is recorded in schema_migrations.
// MySQL commits DDL straight away, so every step is also safe to repeat.
import mysql from 'mysql2/promise';
import { dbConfig } from '../config/db.js';
import * as baseline from './001_baseline.js';
import * as unifyUsers from './002_unify_users.js';
import * as payments from './003_orders_payments.js';
import * as shopFeatures from './004_shop_features.js';

const migrations = [
  { version: 1, name: 'baseline', up: baseline.up },
  { version: 2, name: 'unify_users', up: unifyUsers.up },
  { version: 3, name: 'orders_payments', up: payments.up },
  { version: 4, name: 'shop_features', up: shopFeatures.up },
];

// MySQL locks cover the whole server, so the name includes the database.
const LOCK = `migrate:${dbConfig.database}`.slice(0, 64);

const appliedVersions = async (connection) => {
  const [tables] = await connection.query("SHOW TABLES LIKE 'schema_migrations'");
  if (tables.length === 0) return new Set();
  const [rows] = await connection.query('SELECT version FROM schema_migrations');
  return new Set(rows.map((row) => row.version));
};

export const pendingMigrations = async () => {
  const connection = await mysql.createConnection(dbConfig);
  try {
    const applied = await appliedVersions(connection);
    return migrations.filter((migration) => !applied.has(migration.version)).map((m) => m.name);
  } finally {
    await connection.end();
  }
};

export const migrate = async () => {
  const connection = await mysql.createConnection(dbConfig);
  try {
    const [[lock]] = await connection.query('SELECT GET_LOCK(?, 30) AS ok', [LOCK]);
    if (lock.ok !== 1) throw new Error('Another migration is already running');

    await connection.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version INT PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`);
    const applied = await appliedVersions(connection);
    const ran = [];
    for (const migration of migrations) {
      if (applied.has(migration.version)) continue;
      await migration.up(connection);
      await connection.execute('INSERT INTO schema_migrations (version, name) VALUES (?, ?)',
        [migration.version, migration.name]);
      ran.push(migration.name);
    }
    return ran;
  } finally {
    await connection.query('SELECT RELEASE_LOCK(?)', [LOCK]).catch(() => {});
    await connection.end();
  }
};
