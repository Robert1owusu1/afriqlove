// The rules behind the cart, prices, filters, forms and sales numbers.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { REGIONS as SERVER_REGIONS } from '../backend/config/regions.js';
import { cartReducer, isSoldOut, needsChoice, readCart, toCartItem, toOrderItems } from '../src/cart.js';
import { toCsv } from '../src/csv.js';
import { cleanPhone, isGhanaPhone, REGIONS } from '../src/ghana.js';
import { cedis } from '../src/money.js';
import { safeRedirect } from '../src/safeRedirect.js';
import { salesStats } from '../src/salesStats.js';
import { filterProducts, optionsOf } from '../src/shopFilters.js';
import { sourceOf } from '../src/visits.js';
import { niceTop, toBars } from '../src/visitStats.js';

const cloth = { id: 1, title: 'Cloth', img: '/a.webp', price: '850.00', sizes: ['2 yards', '6 yards'], colors: ['Gold', 'Green'] };
const add = (items, product) => cartReducer(items, { type: 'add', item: toCartItem(product) });

test('a product from the shop can be added, and the same choice adds up', () => {
  const gold = { ...cloth, size: '6 yards', color: 'Gold' };
  const items = add(add([], gold), { ...gold, quantity: 2 });
  assert.equal(items.length, 1);
  assert.deepEqual(toOrderItems(items), [{ productId: 1, quantity: 3, size: '6 yards', color: 'Gold' }]);
});

test('another colour of the same cloth is changed and removed on its own', () => {
  const both = add(add([], { ...cloth, size: '6 yards', color: 'Gold' }), { ...cloth, size: '6 yards', color: 'Green' });
  assert.deepEqual(cartReducer(both, { type: 'quantity', index: 0, quantity: 5 }).map((item) => item.quantity), [5, 1]);
  assert.deepEqual(cartReducer(both, { type: 'remove', index: 0 }).map((item) => item.color), ['Green']);
  const passing = cartReducer(both, { type: 'color', index: 0, color: 'Green' });
  assert.deepEqual(passing.map((item) => [item.color, item.quantity]), [['Green', 1], ['Green', 1]]);
  assert.deepEqual(readCart(JSON.stringify(passing)).map((item) => [item.color, item.quantity]), [['Green', 2]]);
});

test('a cart follows changes the shop makes to a cloth', () => {
  const old = readCart(JSON.stringify([{ id: 1, title: 'Cloth', price: 700, quantity: 2, size: '6 yards', color: 'Gold' }]));
  assert.equal(needsChoice(old[0]), false); // saved without its list of sizes
  const [fresh] = cartReducer(old, { type: 'refresh', product: cloth });
  assert.deepEqual([fresh.price, fresh.quantity, fresh.sizes, needsChoice(fresh)], [850, 2, cloth.sizes, true]);
  const chosen = [toCartItem({ ...cloth, size: '6 yards', color: 'Gold' })];
  assert.equal(cartReducer(chosen, { type: 'refresh', product: cloth }), chosen);
  assert.equal(cartReducer(chosen, { type: 'refresh', product: { ...cloth, sizes: ['4 yards', '8 yards'] } })[0].size, null);
});

test('sizes and colours are never invented', () => {
  const plain = toCartItem({ id: 2, title: 'Headwrap', price: 95.5, sizes: [], colors: [], size: 'M', color: 'default' });
  assert.deepEqual([plain.size, plain.color, needsChoice(plain)], [null, null, false]);
  const open = toCartItem(cloth);
  assert.deepEqual([open.size, open.color, needsChoice(open)], [null, null, true]);
  assert.equal(toCartItem({ ...cloth, sizes: ['8 yards'], colors: [] }).size, '8 yards');
  assert.equal(toCartItem({ ...cloth, size: 'M' }).size, null);
});

test('carts saved by the old site still open, and broken ones do not crash the page', () => {
  const saved = JSON.stringify([{ id: 1, title: 'Cloth', price: 850, quantity: 2, image: '/a.webp', sizes: cloth.sizes, colorsAvailable: cloth.colors, colors: ['Gold'], selectedColor: 'Gold', selectedSize: '6 yards', fabricType: 'Cotton' }]);
  assert.deepEqual(readCart(saved), [{ id: 1, title: 'Cloth', img: '/a.webp', price: 850, quantity: 2, stock: null, sizes: cloth.sizes, colors: cloth.colors, size: '6 yards', color: 'Gold' }]);
  for (const bad of [null, '', '{', '{}', '[null]', '[{}]']) assert.deepEqual(readCart(bad), []);
});

test('quantities stay between 1 and 999', () => {
  for (const [given, kept] of [[0, 1], [-4, 1], ['', 1], [2.9, 2], [5000, 999], ['x', 1]]) assert.equal(toCartItem({ ...cloth, quantity: given }).quantity, kept);
});

test('the cart never holds more than the shop has', () => {
  const few = { ...cloth, stock: 3, sizes: [], colors: [] };
  const items = add(add([], { ...few, quantity: 2 }), { ...few, quantity: 2 });
  assert.equal(items[0].quantity, 3);
  assert.equal(cartReducer(items, { type: 'quantity', index: 0, quantity: 9 })[0].quantity, 3);
  const [gone] = cartReducer(items, { type: 'refresh', product: { ...few, stock: 0 } });
  assert.deepEqual([gone.quantity, isSoldOut(gone), isSoldOut(toCartItem(cloth))], [1, true, false]);
});

test('visits are grouped by where people come from', () => {
  const from = (referrer, search = '') => sourceOf(referrer, search, 'shop.test');
  assert.deepEqual([from('https://l.instagram.com/x'), from('https://www.google.com/'), from('https://news.test/'), from('https://shop.test/a'), from('')], ['instagram', 'google', 'other', 'direct', 'direct']);
  assert.equal(from('', '?from=TikTok'), 'tiktok');
  assert.equal(from('', '?from=<script>'), 'direct');
});

test('the website and the server know the same regions', () => assert.deepEqual(REGIONS, SERVER_REGIONS));

test('prices are shown in cedis', () => {
  assert.equal(cedis('1450'), 'GH₵ 1,450.00');
  assert.equal(cedis(0), 'GH₵ 0.00');
  for (const missing of [null, undefined, '', 'x']) assert.equal(cedis(missing), '');
});

test('the shop filters and sorts prices as numbers', () => {
  const products = [{ ...cloth, id: 1, price: '1000', category: 'Kente cloth' }, { ...cloth, id: 2, price: '95.5', category: 'Accessories', colors: ['Red'] }, { ...cloth, id: 3, price: '850', category: 'kente cloth ' }];
  const ids = (values) => filterProducts(products, values).map((product) => product.id);
  assert.deepEqual(ids({}), [3, 2, 1]);
  assert.deepEqual(ids({ sort: 'cheapest' }), [2, 3, 1]);
  assert.deepEqual(ids({ sort: 'constructor' }), [3, 2, 1]);
  assert.deepEqual(ids({ category: 'Kente cloth', max: '900' }), [3]);
  assert.deepEqual(ids({ color: 'red' }), [2]);
  assert.deepEqual(ids({ min: 'abc' }), [3, 2, 1]);
  assert.equal(optionsOf(products).category.length, 2);
});

test('after signing in, people can only be sent to a page of this shop', () => {
  assert.equal(safeRedirect('/checkout'), '/checkout');
  assert.equal(safeRedirect('/profile?section=orders'), '/profile?section=orders');
  for (const bad of ['https://evil.test', '//evil.test', '/\\evil.test', 'javascript:alert(1)', '', null, '/a\n//b', '/verify-email', '/login?redirect=/x']) assert.equal(safeRedirect(bad), '/');
});

test('Ghana phone numbers are accepted the way people type them', () => {
  for (const good of ['0592197442', '059 219 7442', '059-219-7442', '+233592197442', '233592197442', '00233592197442']) {
    assert.ok(isGhanaPhone(good), good);
    assert.match(cleanPhone(good), /^(\+233|0)\d{9}$/);
  }
  for (const bad of ['', '12345', '05921974420', '+44 7700 900123']) assert.ok(!isGhanaPhone(bad), bad);
  assert.equal(new Set(REGIONS).size, 16);
});

test('only paid orders count as sales, in the right month of the right year', () => {
  const order = (created_at, totalAmount, paymentStatus, orderStatus = 'pending') => ({ created_at, totalAmount, paymentStatus, orderStatus });
  const stats = salesStats([
    order('2026-12-02T10:00:00Z', '100.00', 'paid'), order('2025-12-02T10:00:00Z', '900.00', 'paid', 'delivered'),
    order('2026-12-03T10:00:00Z', '500.00', 'pending'), order('2026-12-03T10:00:00Z', '70.00', 'pending', 'cancelled'),
  ], new Date('2026-12-28T12:00:00Z'));
  assert.deepEqual([stats.total, stats.paidCount, stats.average, stats.toPrepare, stats.unpaid], [1000, 2, 500, 1, 1]);
  assert.deepEqual(stats.byMonth.at(-1), { name: 'Dec 2026', orders: 1, sales: 100 });
  assert.equal(stats.byMonth.length, 6);
});

test('names typed by customers cannot become spreadsheet formulas', () => {
  assert.equal(toCsv([['=HYPERLINK("x")', 'Mensah, Ama', 5]]), '"\'=HYPERLINK(""x"")","Mensah, Ama","5"');
});

test('the visitor chart shows days, or weeks for a long period, and never loses a visit', () => {
  const days = (length) => Array.from({ length }, (_, index) => ({ day: new Date(Date.UTC(2026, 0, 1 + index)).toISOString().slice(0, 10), visits: index }));
  assert.deepEqual(toBars(days(7)).at(-1), { name: '7 Jan', visits: 6 });
  const weeks = toBars(days(91));
  assert.deepEqual([weeks.length, weeks[0].name, weeks.reduce((sum, week) => sum + week.visits, 0)], [13, '1 Jan to 7 Jan', 4095]);
  assert.deepEqual([0, 1, 3, 11, 40, 41, 950].map(niceTop), [2, 2, 4, 20, 40, 60, 1000]);
});
