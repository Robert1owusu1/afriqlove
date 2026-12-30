// Photos in Cloudflare R2. Only the network is faked: requests are signed for real.
import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

const SECRET = 'r2-test-value-that-must-not-leak';
const ENDPOINT = `https://${'a1'.repeat(16)}.r2.cloudflarestorage.com`;
Object.assign(process.env, {
  NODE_ENV: 'production', DB_HOST: 'h', DB_USER: 'u', DB_PASSWORD: 'p', DB_NAME: 'd', DB_SSL: 'true', JWT_SECRET: 'k9'.repeat(24),
  FRONTEND_URL: 'https://shop.test', PAYSTACK_SECRET_KEY: `sk_test_${'a1'.repeat(10)}`, EMAIL_USER: '', EMAIL_PASSWORD: '',
  R2_ENDPOINT: ENDPOINT, R2_BUCKET: 'kente-photos', R2_ACCESS_KEY_ID: 'key-id', R2_SECRET_ACCESS_KEY: SECRET,
});
const { deleteImage, readImage, saveImage, usesR2 } = await import('../services/storage.js');
const { parseEnv } = await import('../config/env.js');

let bucket, calls, broken;
beforeEach(() => { bucket = new Map(); calls = []; broken = null; });
mock.method(globalThis, 'fetch', async (input, init) => {
  const request = new Request(input, init);
  calls.push(request);
  if (broken) return broken();
  const { pathname } = new URL(request.url);
  if (request.method === 'PUT') { bucket.set(pathname, Buffer.from(await request.arrayBuffer())); return new Response(); }
  if (request.method === 'DELETE') { bucket.delete(pathname); return new Response(null, { status: 204 }); }
  return bucket.has(pathname) ? new Response(bucket.get(pathname)) : new Response('<Error/>', { status: 404 });
});

test('photos are saved, read and deleted in the bucket with signed requests', async () => {
  assert.equal(usesR2, true);
  const photo = Buffer.from([1, 2, 3, 255]);
  assert.equal(await saveImage('products', 'a.webp', photo), '/uploads/products/a.webp');
  assert.deepEqual([...bucket.keys()], ['/kente-photos/products/a.webp']);
  assert.deepEqual(await readImage('products', 'a.webp'), photo);
  await deleteImage('products', '/uploads/products/a.webp');
  assert.equal(await readImage('products', 'a.webp'), null);
  assert.equal(calls[0].headers.get('content-type'), 'image/webp');
  for (const call of calls) {
    assert.ok(call.url.startsWith(`${ENDPOINT}/kente-photos/products/`), call.url);
    assert.match(call.headers.get('authorization'), /^AWS4-HMAC-SHA256 Credential=key-id\/\d{8}\/auto\/s3\//);
    assert.ok(!JSON.stringify([...call.headers]).includes(SECRET));
  }
});

test('a storage problem is reported as an error, never as a saved photo', async () => {
  const log = mock.method(console, 'error', () => {});
  for (const answer of [() => new Response('no', { status: 403 }), () => new Response('no bucket', { status: 404 }), () => { throw new TypeError('offline'); }]) {
    broken = answer;
    await assert.rejects(saveImage('products', 'a.webp', Buffer.from('x')), { status: 502 });
  }
  assert.ok(!JSON.stringify(log.mock.calls.map((call) => call.arguments)).includes(SECRET));
  log.mock.restore();
});

test('the R2 settings are accepted only when complete and correct', () => {
  const errors = (changes) => parseEnv({ ...process.env, ...changes }).errors?.map((line) => line.split(' ')[0]);
  assert.equal(errors({}), undefined);
  assert.equal(errors({ R2_ENDPOINT: '', R2_BUCKET: '', R2_ACCESS_KEY_ID: '', R2_SECRET_ACCESS_KEY: '' }), undefined);
  assert.deepEqual(errors({ R2_SECRET_ACCESS_KEY: '' }), ['R2_SECRET_ACCESS_KEY']);
  for (const wrong of [`${ENDPOINT}/kente-photos`, `${ENDPOINT}/`, 'https://evil.test', 'http://a.r2.cloudflarestorage.com']) assert.deepEqual(errors({ R2_ENDPOINT: wrong }), ['R2_ENDPOINT'], wrong);
});
