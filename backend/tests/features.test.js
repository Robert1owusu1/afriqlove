// Stock, orders without an account, delivery by region, discounts, reviews, updates, visits, problems and link previews.
import assert from 'node:assert/strict';
import { readdir } from 'node:fs/promises';
import { after, before, test } from 'node:test';
import { address, startApp } from './helpers/setup.js';

let app, admin, alice;
before(async () => {
  app = await startApp('features');
  admin = (await app.createUser('admin')).api;
  alice = (await app.createUser()).api;
});
after(() => app.stop());

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (check) => { for (let tries = 0; tries < 150 && !await check(); tries += 1) await wait(20); return check(); };
const cloth = (fields) => app.createProduct({ sizes: '[]', price: '100.00', ...fields });
const order = (api, productId, extra = {}, to = {}) => api.post('/api/orders', {
  items: [{ productId, quantity: extra.quantity ?? 1 }], shippingAddress: { ...address, ...to }, paymentMethod: 'momo',
  ...(extra.discountCode && { discountCode: extra.discountCode }),
});
const withToken = (token) => ({ headers: { 'x-order-token': token } });
const start = (api, { id, token }) => api.post('/api/payments/initialize', { orderId: id }, token && withToken(token));
const finish = async (api, placed, reference) => {
  app.answers.set(reference, { status: 'success', reference, amount: placed.totalPesewas, currency: 'GHS', channel: 'mobile_money' });
  return api.post('/api/payments/verify', { reference }, placed.token && withToken(placed.token));
};
const buy = async (api, productId, extra, to) => {
  const placed = await order(api, productId, extra, to);
  assert.equal(placed.status, 201, placed.text);
  const started = await start(api, placed.json);
  assert.equal(started.status, 200, started.text);
  assert.equal((await finish(api, placed.json, started.json.reference)).json.paid, true);
  return placed.json;
};
const stockOf = async (id) => (await app.client().get(`/api/products/${id}`)).json.stock;

test('two people cannot pay for the last cloth', async () => {
  const id = await cloth({ stock: 1 });
  const [one, two] = [app.client(), app.client()];
  const placed = [await order(one, id, {}, { email: 'one@example.com' }), await order(two, id, {}, { email: 'two@example.com' })].map(({ json }) => json);
  const started = await Promise.all([start(one, placed[0]), start(two, placed[1])]);
  assert.deepEqual(started.map(({ status }) => status).sort(), [200, 409]);
  const winner = started.findIndex(({ status }) => status === 200);
  assert.match(started[1 - winner].json.message, /Someone else is paying/);
  // The one who is paying may close the window and start again.
  assert.equal((await start([one, two][winner], placed[winner])).status, 200);
  await finish([one, two][winner], placed[winner], started[winner].json.reference);
  assert.equal(await stockOf(id), 0);
  assert.match((await start([one, two][1 - winner], placed[1 - winner])).json.message, /sold out/);
  const late = await order(app.client(), id);
  assert.deepEqual([late.status, /sold out/.test(late.json.message)], [409, true]);
});

test('stock goes down once when paid, comes back when cancelled, and uncounted cloth is never limited', async () => {
  await app.restart();
  const id = await cloth({ stock: 5 });
  assert.match((await order(alice, id, { quantity: 6 })).json.message, /Only 5 of/);
  const paid = await buy(alice, id, { quantity: 2 });
  assert.equal(await stockOf(id), 3);
  const set = (orderStatus) => admin.put(`/api/orders/${paid.id}`, { orderStatus });
  for (const [status, left] of [['cancelled', 5], ['cancelled', 5], ['shipped', 3], ['delivered', 3]]) {
    assert.equal((await set(status)).status, 200);
    assert.equal(await stockOf(id), left, status);
  }
  const free = await cloth({});
  await buy(alice, free, { quantity: 500 });
  assert.equal(await stockOf(free), null);
});

test('a payment that arrives after the cloth sold out is kept, and the shop is warned', async () => {
  await app.restart();
  const id = await cloth({ stock: 1, title: 'Rare cloth' });
  const slow = (await order(alice, id)).json;
  const { reference } = (await start(alice, slow)).json;
  await app.pool.query('UPDATE stock_holds SET expiresAt = DATE_SUB(NOW(), INTERVAL 1 MINUTE)');
  await app.pool.query("INSERT INTO settings (settingKey, settingValue, settingType) VALUES ('admin_email', 'owner@shop.test', 'string') ON DUPLICATE KEY UPDATE settingValue = VALUES(settingValue)");
  await buy(app.client(), id, {}, { email: 'fast@example.com' });
  await finish(alice, slow, reference);
  assert.equal(await stockOf(id), 0);
  assert.equal((await admin.get(`/api/orders/${slow.id}`)).json.missing[0].title, 'Rare cloth');
  assert.equal((await alice.get(`/api/orders/${slow.id}`)).json.missing, undefined);
  const warned = () => app.emails.some(({ to, text }) => to === 'owner@shop.test' && /Not enough in stock: Rare cloth \(1 missing\)/.test(text));
  assert.ok(await until(warned));
});

test('a guest can order, pay and follow the order, and nobody else can open it', async () => {
  await app.restart();
  const id = await cloth({});
  const guest = app.client();
  const placed = await buy(guest, id, {}, { email: 'Guest@Example.com' });
  assert.match(placed.token, /^[a-f0-9]{64}$/);
  const path = `/api/orders/${placed.id}`;
  assert.equal((await guest.get(path, withToken(placed.token))).json.paymentStatus, 'paid');
  assert.equal((await guest.get(path)).status, 401);
  assert.equal((await alice.get(path)).status, 404);
  for (const wrong of ['x', 'é'.repeat(32), `${placed.token.slice(0, -1)}${placed.token.endsWith('0') ? 1 : 0}`]) {
    assert.equal((await guest.get(path, withToken(encodeURIComponent(wrong)))).status, 404);
  }
  const other = (await order(guest, id)).json;
  assert.equal((await guest.get(`/api/orders/${other.id}`, withToken(placed.token))).status, 404);
  // The email carries a link that works, with the token after # where servers never see it.
  const link = `/order/${placed.id}#${placed.token}`;
  assert.ok(await until(() => app.emails.some(({ to, text }) => to === 'guest@example.com' && text.includes(link))));
  const find = (body) => app.client().post('/api/orders/find', body);
  assert.deepEqual((await find({ orderNumber: placed.orderNumber.toLowerCase(), email: 'guest@example.com' })).json, { id: placed.id, token: placed.token });
  assert.equal((await find({ orderNumber: placed.orderNumber, email: 'someone@example.com' })).status, 404);
});

test('an order of an account cannot be opened with a token or the find form', async () => {
  const { orderToken } = await import('../utils/orderToken.js');
  await app.restart();
  const mine = (await order(alice, await cloth({}))).json;
  assert.equal(mine.token, undefined);
  assert.equal((await app.client().get(`/api/orders/${mine.id}`, withToken(orderToken(mine.id)))).status, 404);
  assert.equal((await app.client().post('/api/orders/find', { orderNumber: mine.orderNumber, email: address.email })).status, 404);
});

test('delivery is charged by region, and free only from the amount the shop chose', async () => {
  await app.restart();
  const id = await cloth({});
  const save = (deliveryFees) => admin.put('/api/settings', { taxRate: 0, shippingCost: 40, deliveryFees });
  assert.equal((await save({ freeFrom: null, regions: { Ashanti: 20, 'Greater Accra': 35.5 } })).status, 200);
  const quote = async (region, quantity = 1) => (await app.client().post('/api/orders/quote', { items: [{ productId: id, quantity }], region })).json;
  assert.deepEqual([(await quote('Ashanti')).shipping, (await quote('Volta')).shipping, (await quote('Greater Accra', 50)).total], ['20.00', '40.00', '5035.50']);
  const unknown = await quote(undefined);
  assert.deepEqual([unknown.shipping, unknown.total], [null, '100.00']);
  assert.equal((await order(alice, id, {}, { region: 'Ashanti' })).json.totalAmount, '120.00');
  assert.equal((await order(alice, id, {}, { region: 'Nowhere' })).status, 400);
  await save({ freeFrom: 300, regions: {} });
  assert.deepEqual([(await quote(undefined, 2)).shipping, (await quote(undefined, 3)).shipping], ['40.00', '0.00']);
  assert.equal((await save({ freeFrom: 300, regions: { Atlantis: 1 } })).status, 400);
  assert.deepEqual((await admin.get('/api/settings')).json.deliveryFees, { freeFrom: 300, regions: {} });
  await save({ freeFrom: 0, regions: {} });
});

test('discount codes lower the price only when they may be used', async () => {
  await app.restart();
  const id = await cloth({});
  const make = (body) => admin.post('/api/admin/discounts', body);
  assert.equal((await make({ code: 'odwira10', kind: 'percent', value: 10, maxUses: 1 })).json.code, 'ODWIRA10');
  assert.equal((await make({ code: 'ODWIRA10', kind: 'percent', value: 5 })).status, 409);
  assert.equal((await make({ code: 'ALL', kind: 'percent', value: 100 })).status, 400);
  await make({ code: 'BIG', kind: 'amount', value: 500 });
  await make({ code: 'OLD', kind: 'amount', value: 5, endsOn: '2020-01-01' });
  await make({ code: 'SOON', kind: 'amount', value: 5, startsOn: '2099-01-01' });
  await make({ code: 'MIN', kind: 'amount', value: 5, minSpend: 150 });
  const quote = async (discountCode) => (await app.client().post('/api/orders/quote', { items: [{ productId: id, quantity: 1 }], discountCode })).json;
  assert.deepEqual([(await quote('odwira10 ')).discount, (await quote('odwira10')).total], ['10.00', '90.00']);
  assert.equal((await quote('BIG')).total, '1.00'); // never free, never negative
  for (const [code, why] of [['OLD', /ended/], ['SOON', /yet/], ['MIN', /from GH₵ 150/], ['NOPE', /not a code/]]) {
    const answer = await quote(code);
    assert.match(answer.discountProblem, why);
    assert.equal(answer.total, '100.00');
    assert.equal((await order(alice, id, { discountCode: code })).status, 409, code);
  }
  assert.equal((await buy(alice, id, { discountCode: 'ODWIRA10' })).discount, '10.00');
  assert.match((await quote('ODWIRA10')).discountProblem, /used up/);
  const big = (await admin.get('/api/admin/discounts')).json.find(({ code }) => code === 'BIG');
  await admin.put(`/api/admin/discounts/${big.id}`, { active: false });
  assert.match((await quote('BIG')).discountProblem, /not a code/);
});

test('only someone who received the cloth can review it, and the shop decides when it shows', async () => {
  await app.restart();
  const id = await cloth({ rating: 5, reviews: 400 }); // numbers typed by hand are never shown as reviews
  const placed = await buy(alice, id);
  const review = (api, body = {}) => api.post(`/api/orders/${placed.id}/reviews`, { productId: id, rating: 4, text: 'Lovely <b>cloth</b>', ...body });
  assert.equal((await review(alice)).status, 409);
  await admin.put(`/api/orders/${placed.id}`, { orderStatus: 'delivered' });
  assert.equal((await review(app.client())).status, 401);
  assert.equal((await review(alice, { rating: 6 })).status, 400);
  assert.equal((await review(alice, { productId: id - 1 })).status, 400);
  assert.equal((await review(alice)).status, 201);
  assert.equal((await review(alice)).status, 409);
  assert.deepEqual((await alice.get(`/api/orders/${placed.id}`)).json.reviewed, [id]);
  const shown = async () => { const { json } = await app.client().get(`/api/products/${id}`); return [json.reviewCount, json.reviewAverage]; };
  assert.deepEqual(await shown(), [0, null]);
  assert.deepEqual((await app.client().get(`/api/products/${id}/reviews`)).json, []);
  const [{ id: reviewId }] = (await admin.get('/api/admin/reviews')).json;
  await admin.put(`/api/admin/reviews/${reviewId}`, { status: 'published' });
  assert.deepEqual(await shown(), [1, '4.00']);
  const [published] = (await app.client().get(`/api/products/${id}/reviews`)).json;
  assert.deepEqual([published.name, published.text], ['Ama O.', 'Lovely <b>cloth</b>']);
  assert.equal(published.orderId, undefined);
  await admin.put(`/api/admin/reviews/${reviewId}`, { status: 'hidden' });
  assert.deepEqual(await shown(), [0, null]);
});

test('the customer is emailed once for each real change of the order', async () => {
  await app.restart();
  const placed = await buy(alice, await cloth({}), {}, { email: 'updates@example.com' });
  const about = () => app.emails.filter(({ to, subject }) => to === 'updates@example.com' && /on the way/.test(subject));
  for (let times = 0; times < 2; times += 1) await admin.put(`/api/orders/${placed.id}`, { orderStatus: 'shipped', note: 'With STC <Kumasi>' });
  assert.ok(await until(() => about().length > 0));
  await wait(100);
  assert.equal(about().length, 1);
  assert.match(about()[0].html, /With STC &lt;Kumasi&gt;/);
});

test('visits are counted once per step, and robots are not', async () => {
  const id = await cloth({ title: 'Seen cloth' });
  const visit = 'ab'.repeat(16);
  const send = (body, agent = 'Mozilla/5.0') => app.client().post('/api/report/visit', { visit, ...body }, { headers: { 'user-agent': agent } });
  assert.equal((await send({ step: 'visit', source: 'whatsapp' })).status, 204);
  await send({ step: 'visit', source: 'google' });
  await send({ step: 'product', productId: id });
  await send({ step: 'visit', visit: 'cd'.repeat(16) }, 'Googlebot/2.1');
  assert.equal((await send({ step: 'visit', email: 'a@b.co' })).status, 400);
  assert.equal((await app.client().post('/api/report/visit', { visit, step: 'visit' }, { headers: { origin: 'https://evil.test' } })).status, 403);
  const report = (await admin.get('/api/admin/visits?days=7')).json;
  assert.equal(report.days.length, 7);
  assert.equal(report.days.at(-1).visits, 1);
  assert.deepEqual(report.sources, [{ source: 'whatsapp', visits: 1 }]);
  assert.deepEqual(report.steps.map((step) => step.visits), [1, 1, 0, 0, 0]);
  assert.deepEqual(report.products[0], { productId: id, title: 'Seen cloth', views: 1, carts: 0 });
});

test('problems are listed and emailed once, without private details', async () => {
  const about = () => app.emails.filter(({ subject }) => /^Problem/.test(subject));
  const send = () => app.client().post('/api/report/problem', { message: 'Checkout broke for ama@example.com 0241234567', place: `/reset-password/${'a1'.repeat(32)}?x=1` });
  for (let times = 0; times < 3; times += 1) assert.equal((await send()).status, 204);
  await until(async () => (await admin.get('/api/admin/problems')).json.some((row) => row.times === 3));
  const [problem] = (await admin.get('/api/admin/problems')).json;
  assert.deepEqual([problem.message, problem.place, problem.times], ['Checkout broke for [email] [number]', '/reset-password/…', 3]);
  assert.equal(about().length, 1);
  // The fault a tester once found: the shop opened at an address that may not take orders.
  await app.client().post('/api/orders/quote', {}, { headers: { origin: 'https://afriqlove-new.vercel.app' } });
  await app.client().post('/api/orders/quote', {}, { headers: { origin: 'https://evil.test' } });
  assert.ok(await until(() => about().some(({ text }) => /afriqlove-new\.vercel\.app, which is not in FRONTEND_URL/.test(text))));
  assert.ok(!(await admin.get('/api/admin/problems')).text.includes('evil.test'));
  assert.equal((await admin.delete('/api/admin/problems')).status, 200);
});

test('the new admin pages are closed to everyone else', async () => {
  for (const [method, path] of [['get', 'discounts'], ['post', 'discounts'], ['put', 'discounts/1'], ['get', 'reviews'], ['put', 'reviews/1'], ['get', 'visits'], ['get', 'problems'], ['delete', 'problems']]) {
    assert.equal((await app.client()[method](`/api/admin/${path}`)).status, 401, path);
    assert.equal((await alice[method](`/api/admin/${path}`)).status, 403, path);
  }
});

test('a shared cloth shows its own name and photo', async () => {
  const { default: sharp } = await import('sharp');
  const form = new FormData();
  form.append('image', new Blob([await sharp({ create: { width: 80, height: 100, channels: 3, background: 'orange' } }).png().toBuffer()]), 'a.png');
  const { image, filename } = (await admin.post('/api/upload', form)).json;
  const id = await cloth({ title: 'Adwene "Asa" <x>', img: image });
  const { text, headers } = await app.client().get(`/api/share/product/${id}`);
  assert.match(headers.get('content-type'), /html/);
  assert.match(text, /og:title" content="Adwene &quot;Asa&quot; &lt;x&gt;"/);
  assert.match(text, new RegExp(`https://shop\\.test/api/share/product/${id}/photo\\.jpg`));
  const photo = await app.client().get(`/api/share/product/${id}/photo.jpg`);
  assert.deepEqual([photo.status, photo.headers.get('content-type')], [200, 'image/jpeg']);
  assert.equal((await app.client().get('/api/share/product/999999')).status, 302);
  assert.match((await app.client().get('/api/share/sitemap.xml')).text, new RegExp(`/product/${id}</loc>`));
  await admin.delete(`/api/upload/${filename}`);
});

test('more photos can be saved with a product', async () => {
  const id = await cloth({});
  const images = ['/uploads/products/b.webp', '/uploads/products/c.webp'];
  assert.deepEqual((await admin.put(`/api/products/${id}`, { images, stock: 3 })).json.images, images);
  assert.equal((await admin.put(`/api/products/${id}`, { images: ['javascript:alert(1)'] })).status, 400);
  assert.equal((await admin.put(`/api/products/${id}`, { stock: -1 })).status, 400);
  assert.equal((await admin.put(`/api/products/${id}`, { stock: null })).json.stock, null);
});

test('the setup list tells the admin what is missing, tests it for real and shows no secrets', async () => {
  assert.equal((await alice.get('/api/admin/setup')).status, 403);
  assert.equal((await app.client().post('/api/admin/setup/email', {})).status, 401);
  const report = await admin.get('/api/admin/setup');
  assert.deepEqual([report.json.payments, report.json.email, report.json.paidOrder, report.json.products > 0], ['test', false, true, true]);
  assert.ok(!report.text.includes('sk_test_'));
  const photo = await admin.post('/api/admin/setup/photos', {});
  assert.equal(photo.status, 200, photo.text);
  const left = await readdir(new URL('../uploads/products', import.meta.url));
  assert.ok(!left.some((name) => name.startsWith('setup-test-')));
  assert.equal((await admin.post('/api/admin/setup/email', {})).status, 503);
});
