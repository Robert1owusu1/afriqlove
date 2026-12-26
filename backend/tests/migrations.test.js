import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { createDatabase } from './helpers/setup.js';

let db, database, migrate, pendingMigrations;
before(async () => {
  ({ connection: db, database } = await createDatabase('migrations'));
  // The original schema, with orders that were deleted together with their user.
  const original = await readFile(new URL('../../branding_house.sql', import.meta.url), 'utf8');
  await db.query(original.replaceAll('branding_house', database));
  await db.query(`ALTER TABLE users ADD COLUMN isEmailVerified TINYINT(1) DEFAULT 0, ADD COLUMN is_email_verified TINYINT(1) DEFAULT 0,
    ADD COLUMN email_verification_token VARCHAR(255);
    INSERT INTO users (id, firstName, lastName, email, password, isEmailVerified, is_email_verified, email_verification_token, created_at) VALUES
      (1, 'V', 'V', 'verified@example.com', 'x', 0, 1, NULL, NOW() - INTERVAL 90 DAY),
      (2, 'U', 'U', 'unverified@example.com', 'x', 0, 0, '123456', NOW() - INTERVAL 90 DAY);
    INSERT INTO orders (userId, orderNumber, items, totalAmount) VALUES (1, 'A', '[]', 5), (2, 'B', '[]', 5);`);
  ({ migrate, pendingMigrations } = await import('../migrations/index.js'));
});
after(async () => {
  const { default: pool } = await import('../config/db.js');
  await pool.end();
  await db.query(`DROP DATABASE ${database}`);
  await db.end();
});

test('an old database is upgraded once, keeping every user and order', async () => {
  assert.equal((await pendingMigrations()).length, 3);
  assert.equal((await migrate()).length, 3);
  assert.deepEqual(await migrate(), []);
  assert.deepEqual(await pendingMigrations(), []);
  const [users] = await db.query('SELECT id, isEmailVerified, email_verification_token AS code FROM users ORDER BY id');
  assert.deepEqual(users.map((user) => ({ ...user })), [{ id: 1, isEmailVerified: 1, code: null }, { id: 2, isEmailVerified: 0, code: null }]);
  const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM orders');
  assert.equal(total, 2);
});

test('the database refuses to delete a user who has orders', async () => {
  await assert.rejects(db.query('DELETE FROM users WHERE id IN (1, 2)'), (error) => error.code.startsWith('ER_ROW_IS_REFERENCED'));
  const [[{ total }]] = await db.query('SELECT COUNT(*) AS total FROM orders');
  assert.equal(total, 2);
});

test('no code deletes user accounts', async () => {
  const { readdir } = await import('node:fs/promises');
  const root = new URL('../', import.meta.url);
  const files = (await readdir(root, { recursive: true })).filter((name) => name.endsWith('.js') && !/node_modules|tests/.test(name));
  assert.ok(files.length > 20);
  for (const file of files) {
    assert.doesNotMatch(await readFile(new URL(file, root), 'utf8'), /DELETE\s+FROM\s+(users|orders|payments)|TRUNCATE/i, file);
  }
});
