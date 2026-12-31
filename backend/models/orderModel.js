import pool from '../config/db.js';

const parse = (value, fallback) => {
  if (value === null || value === undefined) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const toOrder = ({ stockTaken, ...row }) => {
  const shippingAddress = parse(row.shippingAddress, {});
  return {
    ...row,
    items: parse(row.items, []),
    shippingAddress,
    billingAddress: parse(row.billingAddress, {}),
    guest: row.userId === null,
    email: row.email ?? shippingAddress.email ?? null,
    // Cloth that was paid for but had just sold out. For the shop only.
    missing: parse(stockTaken, []).filter((line) => line.taken < line.wanted),
  };
};

const SELECT = `SELECT o.*, u.firstName, u.lastName, u.email FROM orders o LEFT JOIN users u ON o.userId = u.id`;
// Fixed text for each allowed sort, so a request value never becomes part of the query.
const SORT = { created_at: 'o.created_at', totalAmount: 'o.totalAmount', orderStatus: 'o.orderStatus', id: 'o.id' };
const PERIODS = { day: '%Y-%m-%d', week: '%Y-%u', month: '%Y-%m' };

export const pesewasToCedis = (pesewas) => (pesewas / 100).toFixed(2);

const Order = {
  // quote comes from the pricing service, never from the request.
  async create({ userId, orderNumber, quote, shippingAddress, billingAddress, paymentMethod }) {
    const [result] = await pool.execute(
      `INSERT INTO orders (userId, orderNumber, items, totalAmount, totalPesewas, currency, shippingAddress,
         billingAddress, paymentMethod, paymentStatus, orderStatus, shippingCost, tax, discount, discountCode)
       VALUES (?, ?, ?, ?, ?, 'GHS', ?, ?, ?, 'pending', 'pending', ?, ?, ?, ?)`,
      [userId, orderNumber, JSON.stringify(quote.items), pesewasToCedis(quote.totalPesewas), quote.totalPesewas,
        JSON.stringify(shippingAddress), JSON.stringify(billingAddress), paymentMethod,
        pesewasToCedis(quote.shippingPesewas), pesewasToCedis(quote.taxPesewas),
        pesewasToCedis(quote.discountPesewas), quote.discountCode]);
    return Order.findById(result.insertId);
  },

  async findAll({ page, limit, status, paymentStatus, search, sortBy, sortOrder }) {
    const where = [];
    const params = [];
    if (status) { where.push('o.orderStatus = ?'); params.push(status); }
    if (paymentStatus) { where.push('o.paymentStatus = ?'); params.push(paymentStatus); }
    if (search) {
      where.push('(o.orderNumber LIKE ? OR u.firstName LIKE ? OR u.lastName LIKE ? OR u.email LIKE ? OR o.shippingAddress LIKE ?)');
      params.push(...Array(5).fill(`%${search}%`));
    }
    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM orders o LEFT JOIN users u ON o.userId = u.id ${clause}`, params);
    const [rows] = await pool.query(
      `${SELECT} ${clause} ORDER BY ${SORT[sortBy] ?? SORT.created_at} ${sortOrder === 'ASC' ? 'ASC' : 'DESC'} LIMIT ? OFFSET ?`,
      [...params, limit, (page - 1) * limit]);
    return { orders: rows.map(toOrder), pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
  },

  async findById(id) {
    const [rows] = await pool.execute(`${SELECT} WHERE o.id = ?`, [id]);
    return rows[0] ? toOrder(rows[0]) : null;
  },

  async findByNumber(orderNumber) {
    const [rows] = await pool.execute(`${SELECT} WHERE o.orderNumber = ?`, [orderNumber]);
    return rows[0] ? toOrder(rows[0]) : null;
  },

  async findByUserId(userId) {
    const [rows] = await pool.execute(`${SELECT} WHERE o.userId = ? ORDER BY o.created_at DESC`, [userId]);
    return rows.map(toOrder);
  },

  // Order status is the only thing anyone can change by hand. Payment status changes only in services/payments.js.
  async updateStatus(db, id, orderStatus) {
    await db.execute('UPDATE orders SET orderStatus = ? WHERE id = ?', [orderStatus, id]);
  },

  async getStatistics() {
    const [[row]] = await pool.query(`
      SELECT COUNT(*) AS totalOrders,
        COALESCE(SUM(totalAmount), 0) AS totalRevenue,
        COALESCE(SUM(orderStatus = 'pending'), 0) AS pendingOrders,
        COALESCE(SUM(orderStatus = 'processing'), 0) AS processingOrders,
        COALESCE(SUM(orderStatus = 'delivered'), 0) AS deliveredOrders,
        COALESCE(SUM(orderStatus = 'cancelled'), 0) AS cancelledOrders,
        COALESCE(SUM(paymentStatus = 'paid'), 0) AS paidOrders,
        COALESCE(SUM(paymentStatus = 'pending'), 0) AS unpaidOrders
      FROM orders`);
    return Object.fromEntries(Object.entries(row).map(([key, value]) => [key, Number(value)]));
  },

  async salesByPeriod({ startDate, endDate, groupBy }) {
    const where = [];
    const params = [PERIODS[groupBy]];
    if (startDate) { where.push('created_at >= ?'); params.push(startDate); }
    if (endDate) { where.push('created_at < DATE_ADD(?, INTERVAL 1 DAY)'); params.push(endDate); }
    const [rows] = await pool.query(
      `SELECT DATE_FORMAT(created_at, ?) AS period, COUNT(*) AS orderCount,
         SUM(totalAmount) AS revenue, AVG(totalAmount) AS avgOrderValue
       FROM orders ${where.length ? `WHERE ${where.join(' AND ')}` : ''} GROUP BY period ORDER BY period`, params);
    return rows;
  },

  async activeOrderItems() {
    const [rows] = await pool.query("SELECT items FROM orders WHERE orderStatus <> 'cancelled'");
    return rows.map((row) => parse(row.items, []));
  },
};

export default Order;
