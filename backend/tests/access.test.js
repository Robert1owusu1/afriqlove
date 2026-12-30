import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { address, startApp } from './helpers/setup.js';

let app, admin, alice, bob, guest, productId, orderId;
before(async () => {
  app = await startApp('access');
  admin = await app.createUser('admin');
  alice = await app.createUser();
  bob = await app.createUser();
  guest = { api: app.client() };
  productId = await app.createProduct();
  const order = await alice.api.post('/api/orders', { items: [{ productId, quantity: 1, size: 'S' }], shippingAddress: address, paymentMethod: 'card' });
  assert.equal(order.status, 201, order.text);
  orderId = order.json.id;
});
after(() => app.stop());

const product = { title: 'New', img: '/uploads/products/new.webp', price: 10, category: 'Tees' };

test('only admins can use every admin route', async () => {
  const routes = [
    ['post', '/api/products', product], ['put', `/api/products/${productId}`, { price: 1 }], ['delete', `/api/products/${productId}`],
    ['get', '/api/users'], ['get', `/api/users/${bob.user.id}`], ['put', `/api/users/${bob.user.id}`, { role: 'admin' }], ['delete', `/api/users/${bob.user.id}`],
    ['get', '/api/orders'], ['get', '/api/orders/statistics'], ['get', '/api/orders/analytics'], ['get', '/api/orders/top-products'],
    ['put', `/api/orders/${orderId}`, { orderStatus: 'delivered' }], ['put', `/api/orders/${orderId}/deliver`], ['delete', `/api/orders/${orderId}`],
    ['get', '/api/settings'], ['put', '/api/settings', { taxRate: 0 }], ['get', '/api/settings/tax_rate'], ['delete', '/api/settings/tax_rate'],
    ['post', '/api/upload'], ['delete', '/api/upload/a.png'],
  ];
  for (const [method, path, body] of routes) {
    assert.equal((await guest.api[method](path, body)).status, 401, `guest ${method} ${path}`);
    assert.equal((await alice.api[method](path, body)).status, 403, `customer ${method} ${path}`);
  }
  const [[row]] = await app.pool.query('SELECT price FROM product WHERE id = ?', [productId]);
  assert.equal(row.price, '25.50');
  for (const path of ['/api/users', '/api/orders', '/api/orders/statistics', '/api/orders/analytics', '/api/orders/top-products', '/api/settings']) {
    assert.equal((await admin.api.get(path)).status, 200, `admin ${path}`);
  }
});

test('admin can create, update and delete products, and it is audited', async () => {
  const created = await admin.api.post('/api/products', product);
  assert.equal(created.status, 201, created.text);
  assert.equal((await admin.api.put(`/api/products/${created.json.id}`, { price: 12.5 })).json.price, '12.50');
  assert.equal((await admin.api.delete(`/api/products/${created.json.id}`)).status, 200);
  const [rows] = await app.pool.query("SELECT action, actorId FROM audit_log WHERE targetType = 'product' ORDER BY id");
  assert.deepEqual(rows.map((row) => row.action), ['product.created', 'product.updated', 'product.deleted']);
  assert.ok(rows.every((row) => row.actorId === admin.user.id));
});

test('SQL injection through field names is rejected and changes nothing', async () => {
  const names = ['price = 0 WHERE 1=1 -- ', 'title`=(SELECT password FROM users LIMIT 1), `tag', 'id', '__proto__x', 'constructor'];
  for (const name of names) {
    const response = await admin.api.put(`/api/products/${productId}`, { [name]: '1' });
    assert.equal(response.status, 400, name);
  }
  const { default: Product } = await import('../models/productModel.js');
  await Product.update(productId, { 'price = 0 -- ': 1 }); // the model is safe without the schema too
  const [[row]] = await app.pool.query('SELECT price, title FROM product WHERE id = ?', [productId]);
  assert.deepEqual({ ...row }, { price: '25.50', title: 'Kente Tee' });
});

test('SQL injection through values, ids and sorting is harmless', async () => {
  const attack = "x' OR '1'='1";
  assert.deepEqual((await guest.api.get(`/api/products?search=${encodeURIComponent(attack)}`)).json, []);
  assert.deepEqual((await guest.api.get(`/api/products/category/${encodeURIComponent(attack)}`)).json, []);
  assert.equal((await guest.api.get(`/api/products/${encodeURIComponent('1 OR 1=1')}`)).status, 400);
  assert.equal((await guest.api.get(`/api/products?limit=${encodeURIComponent('1; DROP TABLE users')}`)).status, 400);
  assert.equal((await admin.api.get(`/api/orders?sortBy=${encodeURIComponent('id; DROP TABLE users')}`)).status, 400);
  assert.equal((await admin.api.get('/api/users?search[$ne]=1')).status, 400);
  const stored = await admin.api.put(`/api/products/${productId}`, { tag: attack });
  assert.equal(stored.json.tag, attack);
});

test('a customer cannot change their own role, status, email or verification', async () => {
  for (const body of [{ role: 'admin' }, { isActive: true }, { isEmailVerified: 1 }, { tokenVersion: 9 }, { email: 'x@example.com' }, { password: 'whatever123' }, { firstName: 'A', role: 'admin' }]) {
    assert.equal((await alice.api.put('/api/users/profile', body)).status, 400, JSON.stringify(body));
  }
  const signup = await app.client().post('/api/users', { firstName: 'E', lastName: '', email: 'evil@example.com', password: 'long-enough-1', role: 'admin' });
  assert.equal(signup.status, 400);
  assert.equal((await alice.api.get('/api/users/profile')).json.role, 'customer');
  const saved = await alice.api.put('/api/users/profile', { address: '12/4 Oxford St & "Co"' });
  assert.equal(saved.json.address, '12/4 Oxford St & "Co"'); // stored as typed
});

test('a customer cannot view, edit or pay for another user\'s order', async () => {
  assert.equal((await alice.api.get(`/api/orders/${orderId}`)).status, 200);
  assert.equal((await bob.api.get(`/api/orders/${orderId}`)).status, 404);
  assert.equal((await bob.api.put(`/api/orders/${orderId}`, { orderStatus: 'cancelled' })).status, 403);
  assert.equal((await bob.api.post('/api/payments/initialize', { orderId })).status, 404);
  assert.deepEqual((await bob.api.get('/api/orders/myorders')).json, []);
  const mine = await alice.api.post('/api/payments/initialize', { orderId });
  assert.equal((await bob.api.post('/api/payments/verify', { reference: mine.json.reference })).status, 404);
});

test('nobody can mark an order as paid by hand, not even its owner or an admin', async () => {
  assert.equal((await alice.api.put(`/api/orders/${orderId}/pay`)).status, 404);
  assert.equal((await admin.api.put(`/api/orders/${orderId}/pay`)).status, 404);
  assert.equal((await alice.api.put(`/api/orders/${orderId}`, { paymentStatus: 'paid' })).status, 403);
  assert.equal((await admin.api.put(`/api/orders/${orderId}`, { paymentStatus: 'paid' })).status, 400);
  assert.equal((await admin.api.put(`/api/orders/${orderId}`, { orderStatus: 'processing', totalAmount: 1 })).status, 400);
  assert.equal((await alice.api.get(`/api/orders/${orderId}`)).json.paymentStatus, 'pending');
});

test('role changes and deactivation end existing sessions; admins cannot change themselves', async () => {
  const target = await app.createUser();
  assert.equal((await admin.api.put(`/api/users/${admin.user.id}`, { role: 'customer' })).status, 400);
  assert.equal((await admin.api.put(`/api/users/${target.user.id}`, { role: 'admin' })).json.role, 'admin');
  assert.equal((await target.api.get('/api/users/profile')).status, 401);
  await admin.api.put(`/api/users/${target.user.id}`, { role: 'customer' });
  assert.equal((await admin.api.delete(`/api/users/${target.user.id}`)).status, 200);
  const [[row]] = await app.pool.query('SELECT isActive FROM users WHERE id = ?', [target.user.id]);
  assert.equal(row.isActive, 0);
});

test('requests from other sites are blocked and get no CORS access', async () => {
  for (const origin of ['https://evil.vercel.app', 'https://shop.test.evil.com', 'null']) {
    assert.equal((await admin.api.put(`/api/products/${productId}`, { price: 1 }, { headers: { origin } })).status, 403, origin);
    const quote = await guest.api.post('/api/orders/quote', { items: [{ productId, quantity: 1, size: 'S' }] }, { headers: { origin } });
    assert.match(quote.json.message, /open the shop at https:\/\/shop\.test/);
    assert.equal((await admin.api.get('/api/products', { headers: { origin } })).headers.get('access-control-allow-origin'), null);
  }
  assert.equal((await guest.api.get('/api/products')).headers.get('access-control-allow-origin'), 'https://shop.test');
});

test('errors are JSON and never expose stack traces or database details', async () => {
  const calls = [
    await guest.api.get('/api/nope'), await guest.api.get('/api/users/profile'),
    await guest.api.post('/api/users/auth', undefined, { raw: '{bad', headers: { 'content-type': 'application/json' } }),
    await guest.api.post('/api/users/auth', { email: 'a@b.co', password: 'x'.repeat(200000) }),
  ];
  assert.deepEqual(calls.map((call) => call.status), [404, 401, 400, 413]);
  const original = app.pool.query;
  app.pool.query = async () => { throw Object.assign(new Error('SECRET table users'), { sqlState: '42S02', code: 'ER_NO_SUCH_TABLE' }); };
  calls.push(await guest.api.get('/api/products'));
  app.pool.query = original;
  assert.equal(calls.at(-1).status, 500);
  for (const call of calls) {
    assert.ok(call.json?.message, call.text);
    assert.doesNotMatch(call.text, /SECRET|node_modules|at .*:\d+:\d+|stack/i);
  }
});

test('uploads accept only real images and re-encode them', async () => {
  const sharp = (await import('sharp')).default;
  const send = (content, name, type) => {
    const form = new FormData();
    form.append('image', new Blob([content], { type }), name);
    return admin.api.post('/api/upload', form);
  };
  assert.equal((await send('<script>alert(1)</script>', 'a.png', 'image/png')).status, 400);
  assert.equal((await send('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><script>1</script></svg>', 'a.png', 'image/png')).status, 400);
  assert.equal((await send(Buffer.alloc(6 * 1024 * 1024), 'a.png', 'image/png')).status, 413);
  const png = await sharp({ create: { width: 20, height: 20, channels: 3, background: 'red' } }).png().toBuffer();
  const good = await send(Buffer.concat([png, Buffer.from('<?php evil ?>')]), '../../evil.php', 'image/png');
  assert.equal(good.status, 200, good.text);
  assert.match(good.json.image, /^\/uploads\/products\/[0-9a-f-]{36}\.webp$/);
  const shown = await guest.api.get(good.json.image);
  assert.deepEqual([shown.status, shown.headers.get('content-type')], [200, 'image/webp']);
  assert.match(shown.headers.get('cache-control'), /immutable/);
  assert.doesNotMatch(shown.text, /php/);
  for (const path of ['products/missing.webp', 'other/a.webp', 'products/..%2F..%2Fserver.js', 'products/a.svg']) assert.equal((await guest.api.get(`/uploads/${path}`)).status, 404, path);
  assert.equal((await admin.api.delete(`/api/upload/${good.json.filename}`)).status, 200);
});
