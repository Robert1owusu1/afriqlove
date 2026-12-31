import pool, { withTransaction } from '../config/db.js';

const Review = {
  // Gives back false when this cloth from this order already has a review.
  async create({ productId, orderId, name, rating, text }) {
    const [result] = await pool.execute(
      'INSERT IGNORE INTO reviews (productId, orderId, name, rating, text) VALUES (?, ?, ?, ?, ?)', [productId, orderId, name, rating, text]);
    return result.affectedRows > 0;
  },
  async publishedFor(productId) {
    const [rows] = await pool.execute(
      "SELECT id, name, rating, text, created_at FROM reviews WHERE productId = ? AND status = 'published' ORDER BY id DESC LIMIT 50", [productId]);
    return rows;
  },
  async forOrders(orderIds) {
    if (orderIds.length === 0) return [];
    const [rows] = await pool.query('SELECT orderId, productId, rating FROM reviews WHERE orderId IN (?)', [orderIds]);
    return rows;
  },
  async findAll() {
    const [rows] = await pool.query(
      `SELECT r.*, p.title AS product, o.orderNumber FROM reviews r
       LEFT JOIN product p ON p.id = r.productId LEFT JOIN orders o ON o.id = r.orderId
       ORDER BY r.status = 'waiting' DESC, r.id DESC LIMIT 500`);
    return rows;
  },
  async findById(id) {
    const [rows] = await pool.execute('SELECT * FROM reviews WHERE id = ?', [id]);
    return rows[0] ?? null;
  },
  // The stars on a cloth always come from its published reviews.
  setStatus: (review, status) => withTransaction(async (db) => {
    await db.execute('SELECT id FROM product WHERE id = ? FOR UPDATE', [review.productId]);
    await db.execute('UPDATE reviews SET status = ? WHERE id = ?', [status, review.id]);
    const [[sums]] = await db.execute("SELECT COUNT(*) AS total, AVG(rating) AS average FROM reviews WHERE productId = ? AND status = 'published'", [review.productId]);
    await db.execute('UPDATE product SET reviewCount = ?, reviewAverage = ? WHERE id = ?', [sums.total, sums.average, review.productId]);
  }),
};
export default Review;
