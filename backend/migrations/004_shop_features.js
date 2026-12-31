// Stock, several photos, orders without an account, discount codes, reviews, visitor numbers and problem reports.
import { addColumns } from './helpers.js';

const TABLE = 'ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';

export const up = async (connection) => {
  await addColumns(connection, 'product', {
    // NULL means the shop does not count this cloth, so it can always be ordered. Existing products keep selling.
    stock: 'INT',
    images: 'JSON',
    // Worked out from published reviews only. The older rating and reviews columns were typed by hand.
    reviewCount: 'INT NOT NULL DEFAULT 0',
    reviewAverage: 'DECIMAL(3,2)',
  });

  const before = await addColumns(connection, 'orders', {
    // What this order took out of stock, so cancelling puts back exactly that. NULL: nothing taken.
    stockTaken: 'JSON',
    discountCode: 'VARCHAR(40)',
  });
  // Orders paid before stock was counted must not change it later.
  if (!before.has('stockTaken')) await connection.query("UPDATE orders SET stockTaken = '[]' WHERE paymentStatus = 'paid'");
  // An order without a user was placed by a guest.
  await connection.query('ALTER TABLE orders MODIFY COLUMN userId INT NULL');

  // Keeps a cloth for someone while they pay.
  await connection.query(`CREATE TABLE IF NOT EXISTS stock_holds (
    orderId INT NOT NULL,
    productId INT NOT NULL,
    quantity INT NOT NULL,
    holder VARCHAR(300) NOT NULL,
    expiresAt DATETIME NOT NULL,
    PRIMARY KEY (orderId, productId),
    INDEX idx_holds_product (productId)
  ) ${TABLE}`);

  await connection.query(`CREATE TABLE IF NOT EXISTS discount_codes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    code VARCHAR(40) NOT NULL UNIQUE,
    kind ENUM('percent','amount') NOT NULL,
    value DECIMAL(10,2) NOT NULL,
    minSpend DECIMAL(10,2) NOT NULL DEFAULT 0,
    startsOn DATE,
    endsOn DATE,
    maxUses INT,
    active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  ) ${TABLE}`);

  await connection.query(`CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    productId INT NOT NULL,
    orderId INT NOT NULL,
    name VARCHAR(120) NOT NULL,
    rating TINYINT NOT NULL,
    text VARCHAR(1000) NOT NULL DEFAULT '',
    status ENUM('waiting','published','hidden') NOT NULL DEFAULT 'waiting',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_reviews_order_product (orderId, productId),
    INDEX idx_reviews_product (productId, status)
  ) ${TABLE}`);

  // One row per visit and step. visit is a random number that lives until the tab closes, never a person.
  await connection.query(`CREATE TABLE IF NOT EXISTS visit_steps (
    visit CHAR(32) NOT NULL,
    step ENUM('visit','product','cart','checkout','paid') NOT NULL,
    productId INT NOT NULL DEFAULT 0,
    source VARCHAR(20) NOT NULL DEFAULT '',
    day DATE NOT NULL,
    PRIMARY KEY (visit, step, productId),
    INDEX idx_visits_day (day, step)
  ) ${TABLE}`);

  await connection.query(`CREATE TABLE IF NOT EXISTS problems (
    fingerprint CHAR(64) PRIMARY KEY,
    source ENUM('website','server') NOT NULL,
    message VARCHAR(500) NOT NULL,
    place VARCHAR(200) NOT NULL DEFAULT '',
    times INT NOT NULL DEFAULT 1,
    firstSeen DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    lastSeen DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    emailedAt DATETIME,
    INDEX idx_problems_seen (lastSeen)
  ) ${TABLE}`);
};
