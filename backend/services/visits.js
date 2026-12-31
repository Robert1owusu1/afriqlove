// Counts visits without cookies, names or addresses. The numbers are for the shop's own admin page.
import pool from '../config/db.js';

const STEPS = ['visit', 'product', 'cart', 'checkout', 'paid'];

export const saveStep = async ({ visit, step, productId, source }) => {
  await pool.execute('INSERT IGNORE INTO visit_steps (visit, step, productId, source, day) VALUES (?, ?, ?, ?, CURDATE())',
    [visit, step, ['product', 'cart'].includes(step) ? productId : 0, step === 'visit' ? source : '']);
};

export const visitReport = async (days) => {
  const since = 'day > DATE_SUB(CURDATE(), INTERVAL ? DAY)';
  const [[perDay], [steps], [sources], [products], [[{ today }]]] = await Promise.all([
    pool.query(`SELECT DATE_FORMAT(day, '%Y-%m-%d') AS day, COUNT(*) AS visits FROM visit_steps WHERE step = 'visit' AND ${since} GROUP BY 1`, [days]),
    pool.query(`SELECT step, COUNT(DISTINCT visit) AS visits FROM visit_steps WHERE ${since} GROUP BY step`, [days]),
    pool.query(`SELECT source, COUNT(*) AS visits FROM visit_steps WHERE step = 'visit' AND ${since} GROUP BY source ORDER BY visits DESC`, [days]),
    pool.query(`SELECT v.productId, p.title, SUM(v.step = 'product') AS views, SUM(v.step = 'cart') AS carts
      FROM visit_steps v JOIN product p ON p.id = v.productId WHERE v.productId > 0 AND ${since}
      GROUP BY v.productId, p.title ORDER BY views DESC, carts DESC LIMIT 10`, [days]),
    pool.query("SELECT DATE_FORMAT(CURDATE(), '%Y-%m-%d') AS today"),
  ]);
  const counted = new Map(perDay.map((row) => [row.day, row.visits]));
  const inStep = new Map(steps.map((row) => [row.step, row.visits]));
  const end = Date.parse(today);
  return {
    // Days without visits are included, so the chart has no gaps.
    days: Array.from({ length: days }, (_, index) => {
      const day = new Date(end - (days - 1 - index) * 86_400_000).toISOString().slice(0, 10);
      return { day, visits: counted.get(day) ?? 0 };
    }),
    steps: STEPS.map((step) => ({ step, visits: inStep.get(step) ?? 0 })),
    sources,
    products: products.map((row) => ({ ...row, views: Number(row.views), carts: Number(row.carts) })),
  };
};
