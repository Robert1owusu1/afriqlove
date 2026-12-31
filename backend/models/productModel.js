import pool from '../config/db.js';

// The only product columns a request can write, and how each value is stored.
const asJson = (value) => JSON.stringify(value);
const asFlag = (value) => (value ? 1 : 0);
const asIs = (value) => value;
const WRITABLE = {
  title: asIs, img: asIs, rating: asIs, price: asIs, originalPrice: asIs, color: asIs, category: asIs,
  sizes: asJson, printType: asIs, material: asIs, reviews: asIs, isCustomizable: asFlag, colors: asJson,
  tag: asIs, fabricType: asIs, productionTime: asIs, featured: asFlag, basePrice: asIs,
  images: asJson, stock: asIs,
};
const COLUMNS = `id, reviewCount, reviewAverage, ${Object.keys(WRITABLE).join(', ')}`;

const parseList = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || value === '') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return value.split(',').map((part) => part.trim()).filter(Boolean);
  }
};

const toProduct = (row) => ({
  ...row,
  sizes: parseList(row.sizes),
  colors: parseList(row.colors),
  images: parseList(row.images),
  isCustomizable: Boolean(row.isCustomizable),
  featured: Boolean(row.featured),
});

const filters = ({ category, featured, search, minPrice, maxPrice }) => {
  const where = [];
  const params = [];
  if (category) { where.push('category = ?'); params.push(category); }
  if (featured !== undefined) { where.push('featured = ?'); params.push(featured ? 1 : 0); }
  if (search) {
    where.push('(title LIKE ? OR category LIKE ? OR tag LIKE ?)');
    params.push(...Array(3).fill(`%${search}%`));
  }
  if (minPrice !== undefined) { where.push('price >= ?'); params.push(minPrice); }
  if (maxPrice !== undefined) { where.push('price <= ?'); params.push(maxPrice); }
  return { clause: where.length ? `WHERE ${where.join(' AND ')}` : '', params };
};

const writable = (data) => Object.keys(WRITABLE).filter((column) => data[column] !== undefined);

const Product = {
  async findAll({ limit = 100, offset = 0, ...options }) {
    const { clause, params } = filters(options);
    const [rows] = await pool.query(
      `SELECT ${COLUMNS} FROM product ${clause} ORDER BY id DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
    return rows.map(toProduct);
  },

  async count(options) {
    const { clause, params } = filters(options);
    const [rows] = await pool.query(`SELECT COUNT(*) AS total FROM product ${clause}`, params);
    return rows[0].total;
  },

  async findTrending({ limit = 5, offset = 0 }) {
    const [rows] = await pool.query(
      `SELECT ${COLUMNS} FROM product
       ORDER BY (COALESCE(rating, 0) * 0.6 + (COALESCE(reviews, 0) / 100) * 0.4) DESC, id DESC
       LIMIT ? OFFSET ?`, [limit, offset]);
    return rows.map(toProduct);
  },

  async findById(id) {
    const [rows] = await pool.execute(`SELECT ${COLUMNS} FROM product WHERE id = ?`, [id]);
    return rows[0] ? toProduct(rows[0]) : null;
  },

  async findByIds(ids) {
    if (ids.length === 0) return [];
    const [rows] = await pool.query(`SELECT ${COLUMNS} FROM product WHERE id IN (?)`, [ids]);
    return rows.map(toProduct);
  },

  async create(data) {
    const columns = writable(data);
    const [result] = await pool.execute(
      `INSERT INTO product (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
      columns.map((column) => WRITABLE[column](data[column])));
    return Product.findById(result.insertId);
  },

  async update(id, data) {
    const columns = writable(data);
    if (columns.length > 0) {
      await pool.execute(
        `UPDATE product SET ${columns.map((column) => `${column} = ?`).join(', ')} WHERE id = ?`,
        [...columns.map((column) => WRITABLE[column](data[column])), id]);
    }
    return Product.findById(id);
  },

  async delete(id) {
    const [result] = await pool.execute('DELETE FROM product WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  async getCategories() {
    const [rows] = await pool.query('SELECT DISTINCT category FROM product WHERE category IS NOT NULL ORDER BY category');
    return rows.map((row) => row.category);
  },
};

export default Product;
