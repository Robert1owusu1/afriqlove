import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { after, before, test } from 'node:test';
import { address, PAYSTACK_KEY, startApp } from './helpers/setup.js';

let app, alice, bob, productId;
before(async () => {
  app = await startApp('payments');
  alice = await app.createUser();
  bob = await app.createUser();
  productId = await app.createProduct();
});
after(() => app.stop());

// 2 x 25.50 = 51.00, free shipping, 10% tax = 56.10
const body = () => ({ items: [{ productId, quantity: 2, size: 's' }], shippingAddress: address, paymentMethod: 'card' });
const TOTAL = 5610;
const placeOrder = async (who = alice) => {
  await app.restart(); // clears the one-minute order limit
  const response = await who.api.post('/api/orders', body());
  assert.equal(response.status, 201, response.text);
  return response.json;
};
const pay = async (order, who = alice) => (await who.api.post('/api/payments/initialize', { orderId: order.id })).json.reference;
const paystackSays = (reference, fields = {}) =>
  app.answers.set(reference, { status: 'success', reference, amount: TOTAL, currency: 'GHS', channel: 'card', ...fields });
const webhook = (event, signature) => {
  const raw = typeof event === 'string' ? event : JSON.stringify(event);
  return app.client().post('/api/payments/paystack-webhook', undefined, {
    raw, headers: {
      origin: '', 'content-type': 'application/json',
      'x-paystack-signature': signature ?? crypto.createHmac('sha512', PAYSTACK_KEY).update(raw).digest('hex'),
    },
  });
};
const statusOf = async (order) => {
  const [[row]] = await app.pool.query('SELECT paymentStatus, orderStatus FROM orders WHERE id = ?', [order.id]);
  return `${row.paymentStatus}/${row.orderStatus}`;
};

test('prices, totals and paid status sent by the browser are rejected', async () => {
  const items = body().items;
  for (const extra of [{ totalAmount: 1 }, { paymentStatus: 'paid' }, { discount: 50 }, { tax: 0 }, { shippingCost: 0 }, { userId: bob.user.id }]) {
    assert.equal((await alice.api.post('/api/orders', { ...body(), ...extra })).status, 400, JSON.stringify(extra));
  }
  await app.restart();
  for (const change of [{ price: 0.01 }, { quantity: 0 }, { quantity: -1 }, { quantity: 1.5 }, { size: 'XXL' }, { size: null }, { productId: 99999 }]) {
    assert.equal((await alice.api.post('/api/orders', { ...body(), items: [{ ...items[0], ...change }] })).status, 400, JSON.stringify(change));
  }
});

test('the server sets the price from the database', async () => {
  const order = await placeOrder();
  assert.equal(order.totalPesewas, TOTAL);
  assert.deepEqual([order.totalAmount, order.tax, order.shippingCost, order.currency, order.paymentStatus], ['56.10', '5.10', '0.00', 'GHS', 'pending']);
  assert.equal(order.shippingAddress.address, address.address); // stored as typed
  const quote = await alice.api.post('/api/orders/quote', { items: [{ productId, quantity: 1, size: 'M' }] });
  assert.deepEqual([quote.json.subtotal, quote.json.tax, quote.json.shipping, quote.json.total], ['25.50', '2.55', '5.00', '33.05']);
  await pay(order);
  const sent = app.paystack.initialize.mock.calls.at(-1).arguments[0];
  assert.deepEqual([sent.amountPesewas, sent.email], [TOTAL, alice.user.email]);
});

test('a confirmed payment marks the order as paid once', async () => {
  const order = await placeOrder();
  const reference = await pay(order);
  assert.equal((await alice.api.post('/api/payments/verify', { reference })).json.paid, false);
  assert.equal(await statusOf(order), 'pending/pending');
  paystackSays(reference);
  assert.deepEqual((await alice.api.post('/api/payments/verify', { reference })).json, { status: 'success', orderId: order.id, paid: true });
  assert.equal(await statusOf(order), 'paid/processing');
  assert.equal((await alice.api.post('/api/payments/initialize', { orderId: order.id })).status, 409);
});

test('a paid order is emailed once to the customer and once to the shop', async () => {
  await app.pool.query("INSERT INTO settings (settingKey, settingValue, settingType) VALUES ('admin_email', 'owner@shop.test', 'string') ON DUPLICATE KEY UPDATE settingValue = 'owner@shop.test'");
  const order = await placeOrder();
  const reference = await pay(order);
  const about = () => app.emails.filter(({ subject }) => subject.includes(order.orderNumber));
  await alice.api.post('/api/payments/verify', { reference });
  assert.equal(about().length, 0);
  paystackSays(reference);
  await Promise.all([1, 2, 3].map(() => alice.api.post('/api/payments/verify', { reference })));
  for (let tries = 0; about().length < 2 && tries < 100; tries += 1) await new Promise((resolve) => setTimeout(resolve, 20));
  await new Promise((resolve) => setTimeout(resolve, 100)); // time for a wrong extra email to show up
  assert.deepEqual(about().map(({ to }) => to).sort(), [address.email, 'owner@shop.test']);
  for (const { html, text } of about()) {
    assert.match(text, /2 × Kente Tee, S: GH₵ 51\.00[\s\S]*Delivery: Free[\s\S]*Tax: GH₵ 5\.10[\s\S]*Total paid: GH₵ 56\.10/);
    assert.match(html, /O&#39;Brien/);
  }
});

test('wrong amount, currency or reference never pays an order', async () => {
  for (const wrong of [{ amount: TOTAL - 1 }, { amount: 1 }, { amount: String(TOTAL) }, { currency: 'NGN' }, { reference: 'other' }]) {
    const order = await placeOrder();
    const reference = await pay(order);
    paystackSays(reference, wrong);
    const event = { event: 'charge.success', data: { reference, amount: TOTAL, currency: 'GHS', status: 'success' } };
    assert.equal((await webhook(event)).status, 200);
    assert.equal(await statusOf(order), 'pending/pending', JSON.stringify(wrong));
  }
  for (const status of ['failed', 'abandoned', 'pending', 'reversed']) {
    const order = await placeOrder();
    const reference = await pay(order);
    paystackSays(reference, { status });
    await alice.api.post('/api/payments/verify', { reference });
    assert.equal(await statusOf(order), 'pending/pending', status);
  }
});

test('webhooks need a valid signature over the exact bytes', async () => {
  const order = await placeOrder();
  const reference = await pay(order);
  paystackSays(reference);
  const raw = `{ "event":"charge.success",  "data":{"reference":"${reference}","note":"a\\/b <&> \\u00e9"} }`;
  const good = crypto.createHmac('sha512', PAYSTACK_KEY).update(raw).digest('hex');
  for (const bad of ['', 'zz', good.slice(0, -2), `${good.slice(0, -2)}00`, crypto.createHmac('sha512', 'wrong').update(raw).digest('hex')]) {
    if (bad !== good) assert.equal((await webhook(raw, bad)).status, 401, bad);
  }
  assert.equal((await webhook(raw.replace('  ', ' '), good)).status, 401);
  assert.equal(await statusOf(order), 'pending/pending');
  assert.equal((await webhook(raw)).status, 200);
  assert.equal(await statusOf(order), 'paid/processing');
});

test('repeated and simultaneous webhooks settle a payment once', async () => {
  const order = await placeOrder();
  const reference = await pay(order);
  paystackSays(reference);
  const event = { event: 'charge.success', data: { reference } };
  const results = await Promise.all([...Array(8).fill().map(() => webhook(event)), alice.api.post('/api/payments/verify', { reference })]);
  assert.ok(results.every((result) => result.status === 200), results.map((r) => r.status).join());
  await webhook(event);
  const [rows] = await app.pool.query("SELECT id FROM audit_log WHERE action = 'payment.success' AND targetId = ?", [String(order.id)]);
  assert.equal(rows.length, 1);
});

test('one payment reference cannot pay for two orders', async () => {
  const [first, second] = [await placeOrder(), await placeOrder()];
  const reference = await pay(first);
  paystackSays(reference);
  await alice.api.post('/api/payments/verify', { reference });
  await webhook({ event: 'charge.success', data: { reference, metadata: { orderId: second.id } } });
  assert.equal((await alice.api.post('/api/payments/verify', { reference, orderId: second.id })).status, 400);
  assert.equal(await statusOf(second), 'pending/pending');
  await assert.rejects(app.pool.query('INSERT INTO payments (reference, orderId, amountPesewas) VALUES (?, ?, 1)', [reference, second.id]), /Duplicate/);
});

test('a second payment for a paid order is recorded for refund', async () => {
  const order = await placeOrder();
  const references = [await pay(order), await pay(order)];
  for (const reference of references) {
    paystackSays(reference);
    await alice.api.post('/api/payments/verify', { reference });
  }
  const [rows] = await app.pool.query('SELECT status FROM payments WHERE orderId = ? ORDER BY status', [order.id]);
  assert.deepEqual(rows.map((row) => row.status), ['success', 'duplicate']);
});

test('a payment approved after the window was closed is found before another one starts', async () => {
  const order = await placeOrder();
  const reference = await pay(order);
  paystackSays(reference, { status: 'pending' });
  const start = () => alice.api.post('/api/payments/initialize', { orderId: order.id });
  const waiting = await start();
  assert.equal(waiting.status, 409);
  assert.match(waiting.json.message, /still waiting/);
  await app.pool.query('UPDATE payments SET created_at = DATE_SUB(NOW(), INTERVAL 1 HOUR) WHERE reference = ?', [reference]);
  assert.equal((await start()).status, 200); // an old attempt does not block the order for ever
  paystackSays(reference);
  assert.equal((await start()).status, 409);
  assert.equal(await statusOf(order), 'paid/processing');
});

test('an order can be paid another way without placing it again', async () => {
  const order = await placeOrder();
  assert.equal((await alice.api.post('/api/payments/initialize', { orderId: order.id, paymentMethod: 'momo' })).status, 200);
  assert.deepEqual(app.paystack.initialize.mock.calls.at(-1).arguments[0].channels, ['mobile_money']);
  const [[row]] = await app.pool.query('SELECT paymentMethod FROM orders WHERE id = ?', [order.id]);
  assert.equal(row.paymentMethod, 'momo');
  assert.equal((await alice.api.post('/api/payments/initialize', { orderId: order.id, paymentMethod: 'free' })).status, 400);
  assert.equal((await bob.api.post('/api/payments/initialize', { orderId: order.id, paymentMethod: 'momo' })).status, 404);
});

test('unknown references are ignored and Paystack failures are retried', async () => {
  assert.equal((await webhook({ event: 'charge.success', data: { reference: 'someone-elses' } })).status, 200);
  const order = await placeOrder();
  const reference = await pay(order);
  const { HttpError } = await import('../utils/httpError.js');
  app.paystack.verify.mock.mockImplementationOnce(async () => { throw new HttpError(502, 'down'); });
  assert.equal((await webhook({ event: 'charge.success', data: { reference } })).status, 502);
  assert.equal(await statusOf(order), 'pending/pending');
});

test('paid orders cannot be removed', async () => {
  const admin = await app.createUser('admin');
  const order = await placeOrder();
  const reference = await pay(order);
  paystackSays(reference);
  await alice.api.post('/api/payments/verify', { reference });
  assert.equal((await admin.api.delete(`/api/orders/${order.id}`)).status, 409);
});

test('the quote is public, saves nothing, and tax and shipping come from the admin settings', async () => {
  const admin = await app.createUser('admin');
  const saved = await admin.api.put('/api/settings', { taxRate: 12.5, shippingCost: 15, email: '' });
  assert.equal(saved.status, 200, saved.text);
  const [[before]] = await app.pool.query('SELECT COUNT(*) AS total FROM orders');
  const quote = await app.client().post('/api/orders/quote', { items: [{ productId, quantity: 1, size: 'M' }] });
  assert.deepEqual([quote.json.tax, quote.json.shipping, quote.json.total, quote.json.taxPercent], ['3.19', '15.00', '43.69', 12.5]);
  const [[now]] = await app.pool.query('SELECT COUNT(*) AS total FROM orders');
  assert.equal(now.total, before.total);
  assert.equal((await admin.api.put('/api/settings', { taxRate: 10, shippingCost: 5 })).status, 200);
});
