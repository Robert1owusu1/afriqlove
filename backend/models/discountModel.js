import pool from '../config/db.js';

const COLUMNS = ['code', 'kind', 'value', 'minSpend', 'startsOn', 'endsOn', 'maxUses', 'active'];
// Only paid orders use up a code.
const SELECT = `SELECT d.id, d.code, d.kind, d.value, d.minSpend, d.maxUses, d.active,
    DATE_FORMAT(d.startsOn, '%Y-%m-%d') AS startsOn, DATE_FORMAT(d.endsOn, '%Y-%m-%d') AS endsOn,
    (d.startsOn IS NOT NULL AND d.startsOn > CURDATE()) AS early, (d.endsOn IS NOT NULL AND d.endsOn < CURDATE()) AS late,
    (SELECT COUNT(*) FROM orders o WHERE o.discountCode = d.code AND o.paymentStatus = 'paid') AS uses
  FROM discount_codes d`;
const toDiscount = (row) => ({ ...row, active: Boolean(row.active), early: Boolean(row.early), late: Boolean(row.late), uses: Number(row.uses) });

const Discount = {
  async findAll() {
    const [rows] = await pool.query(`${SELECT} ORDER BY d.id DESC LIMIT 500`);
    return rows.map(toDiscount);
  },
  async findById(id) {
    const [rows] = await pool.execute(`${SELECT} WHERE d.id = ?`, [id]);
    return rows[0] ? toDiscount(rows[0]) : null;
  },
  async findByCode(code) {
    const [rows] = await pool.execute(`${SELECT} WHERE d.code = ?`, [code]);
    return rows[0] ? toDiscount(rows[0]) : null;
  },
  async create(data) {
    const columns = COLUMNS.filter((column) => data[column] !== undefined);
    const [result] = await pool.execute(
      `INSERT INTO discount_codes (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`, columns.map((column) => data[column]));
    return Discount.findById(result.insertId);
  },
  async setActive(id, active) {
    await pool.execute('UPDATE discount_codes SET active = ? WHERE id = ?', [active ? 1 : 0, id]);
    return Discount.findById(id);
  },
};
export default Discount;
