import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

const good = {
  NODE_ENV: 'production', DB_HOST: 'h', DB_USER: 'u', DB_PASSWORD: 'p', DB_NAME: 'd', DB_SSL: 'true', JWT_SECRET: 'k9'.repeat(24),
  FRONTEND_URL: 'https://shop.example.com', PAYSTACK_SECRET_KEY: `sk_test_${'a1'.repeat(10)}`,
};
Object.assign(process.env, good);
const { parseEnv } = await import('../config/env.js');

test('a complete configuration is accepted', () => assert.equal(parseEnv(good).errors, undefined));

test('missing, weak and placeholder values are refused without showing them', () => {
  const cases = [
    ['JWT_SECRET', undefined], ['JWT_SECRET', 'short1'], ['JWT_SECRET', 'your-session-secret-change-in-production'],
    ['DB_PASSWORD', ''], ['DB_SSL', 'false'], ['FRONTEND_URL', 'https://<your-site>.vercel.app'], ['FRONTEND_URL', 'https://shop.example.com/'],
    ['FRONTEND_URL', 'http://shop.example.com'], ['FRONTEND_URL', '*'], ['PAYSTACK_SECRET_KEY', undefined], ['PAYSTACK_SECRET_KEY', 'pk_test_abcdefghijkl'],
  ];
  for (const [name, value] of cases) {
    const { errors } = parseEnv({ ...good, [name]: value });
    assert.ok(errors?.some((line) => line.startsWith(name)), `${name}=${value}`);
    if (value?.length > 5) assert.ok(!errors.join().includes(value));
  }
  assert.ok(parseEnv({ ...good, NODE_ENV: 'development', PAYSTACK_SECRET_KEY: `sk_live_${'a1'.repeat(10)}` }).errors);
});

test('email needs a real sender address once it is switched on', () => {
  const on = { ...good, EMAIL_USER: 'shop@kente.test', EMAIL_PASSWORD: 'p' };
  for (const from of [undefined, '', 'Afriqlove Kente Palace', 'Shop <not-an-address>']) {
    assert.deepEqual(parseEnv({ ...on, EMAIL_FROM: from }).errors?.map((line) => line.split(' ')[0]), ['EMAIL_FROM'], from);
  }
  for (const from of ['shop@kente.test', 'Afriqlove Kente Palace <shop@kente.test>']) assert.equal(parseEnv({ ...on, EMAIL_FROM: from }).env.EMAIL_FROM, from);
  assert.equal(parseEnv(good).errors, undefined);
});

test('the server exits when a secret is missing', () => {
  const result = spawnSync(process.execPath, ['server.js'], {
    cwd: new URL('../', import.meta.url), encoding: 'utf8', env: { PATH: process.env.PATH, ...good, JWT_SECRET: '' },
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /JWT_SECRET/);
});
