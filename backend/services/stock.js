// Counts cloth. Stock goes down when an order is paid and comes back when a paid order is cancelled.
// While someone pays, their cloth is held, so two people cannot pay for the last piece at once.
import { withTransaction } from '../config/db.js';
import { HttpError } from '../utils/httpError.js';

const HOLD_MINUTES = 15;

// The same cloth in two colours is counted together.
export const quantities = (items) => {
  const totals = new Map();
  for (const item of items) {
    const id = Number(item.productId ?? item.product);
    if (id > 0) totals.set(id, (totals.get(id) ?? 0) + (Number(item.quantity ?? item.qty) || 0));
  }
  return totals;
};

export const notEnough = ({ title, stock }) => new HttpError(409, stock > 0
  ? `Only ${stock} of ${title} left. Please lower the quantity.`
  : `${title} is sold out. Please remove it from your cart.`);

// Always in the order of id, so two orders never wait for each other.
const lockProducts = async (db, ids) => {
  if (ids.length === 0) return [];
  const [rows] = await db.query('SELECT id, title, stock FROM product WHERE id IN (?) ORDER BY id FOR UPDATE', [ids]);
  return rows;
};

export const holdStock = (order) => withTransaction(async (db) => {
  const wanted = quantities(order.items);
  const ids = [...wanted.keys()];
  const products = await lockProducts(db, ids);
  if (products.length < ids.length) throw new HttpError(409, 'A cloth in this order is no longer in the shop. Please place a new order.');
  const holder = order.userId ? `user:${order.userId}` : `guest:${order.email}`;
  // Someone who starts again must not be blocked by their own first try.
  await db.query('DELETE FROM stock_holds WHERE productId IN (?) AND (expiresAt < NOW() OR holder = ?)', [ids, holder]);
  const [held] = await db.query('SELECT productId, SUM(quantity) AS quantity FROM stock_holds WHERE productId IN (?) GROUP BY productId', [ids]);
  const heldFor = new Map(held.map((row) => [row.productId, Number(row.quantity)]));

  for (const product of products) {
    if (product.stock === null) continue;
    const quantity = wanted.get(product.id);
    if (product.stock < quantity) throw notEnough(product);
    if (product.stock - (heldFor.get(product.id) ?? 0) < quantity) {
      throw new HttpError(409, `Someone else is paying for ${product.title} right now. Please try again in ${HOLD_MINUTES} minutes.`);
    }
    await db.execute(
      `INSERT INTO stock_holds (orderId, productId, quantity, holder, expiresAt)
       VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ${HOLD_MINUTES} MINUTE))`, [order.id, product.id, quantity, holder]);
  }
});

const parse = (value) => (typeof value === 'string' ? JSON.parse(value) : value);

// Makes the stock agree with the order. Call it inside the transaction that changed the order.
// Safe to call again: the order remembers what it took.
export const syncStock = async (db, orderId) => {
  const [[order]] = await db.execute('SELECT items, paymentStatus, orderStatus, stockTaken FROM orders WHERE id = ? FOR UPDATE', [orderId]);
  const taken = parse(order.stockTaken);
  const cancelled = order.orderStatus === 'cancelled';
  const shouldTake = order.paymentStatus === 'paid' && !cancelled;

  if (shouldTake && !taken) {
    const wanted = quantities(parse(order.items));
    const lines = [];
    for (const product of await lockProducts(db, [...wanted.keys()])) {
      if (product.stock === null) continue;
      // A payment approved very late can arrive after the last piece was sold. The shop is told about it.
      const line = { productId: product.id, title: product.title, wanted: wanted.get(product.id), taken: Math.min(product.stock, wanted.get(product.id)) };
      await db.execute('UPDATE product SET stock = stock - ? WHERE id = ?', [line.taken, product.id]);
      lines.push(line);
    }
    await db.execute('UPDATE orders SET stockTaken = ? WHERE id = ?', [JSON.stringify(lines), orderId]);
  }
  if (!shouldTake && taken) {
    await lockProducts(db, taken.map((line) => line.productId));
    for (const line of taken) {
      await db.execute('UPDATE product SET stock = stock + ? WHERE id = ? AND stock IS NOT NULL', [line.taken, line.productId]);
    }
    await db.execute('UPDATE orders SET stockTaken = NULL WHERE id = ?', [orderId]);
  }
  if (order.paymentStatus === 'paid' || cancelled) await db.execute('DELETE FROM stock_holds WHERE orderId = ?', [orderId]);
};
