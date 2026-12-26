// Server-priced orders, one row per payment attempt, and an audit log.
import { addColumns } from './helpers.js';

export const up = async (connection) => {
  await addColumns(connection, 'orders', {
    // Money is calculated and compared in whole pesewas. NULL marks orders from before this change.
    totalPesewas: 'INT',
    currency: "CHAR(3) NOT NULL DEFAULT 'GHS'",
    paidAt: 'DATETIME',
  });

  // Deleting an account used to delete its orders. Now the database refuses instead.
  const [keys] = await connection.query(`
    SELECT k.CONSTRAINT_NAME AS name, r.DELETE_RULE AS deleteRule
    FROM information_schema.KEY_COLUMN_USAGE k
    JOIN information_schema.REFERENTIAL_CONSTRAINTS r
      ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME
    WHERE k.TABLE_SCHEMA = DATABASE() AND k.TABLE_NAME = 'orders' AND k.COLUMN_NAME = 'userId'`);
  for (const key of keys.filter((row) => row.deleteRule === 'CASCADE')) {
    await connection.query('ALTER TABLE orders DROP FOREIGN KEY ??', [key.name]);
  }
  if (!keys.some((row) => row.deleteRule !== 'CASCADE')) {
    await connection.query('ALTER TABLE orders ADD CONSTRAINT fk_orders_user FOREIGN KEY (userId) REFERENCES users(id) ON DELETE RESTRICT');
  }

  // The reference is the primary key, so one reference can only ever belong to one order.
  await connection.query(`CREATE TABLE IF NOT EXISTS payments (
    reference VARCHAR(100) PRIMARY KEY,
    orderId INT NOT NULL,
    amountPesewas INT NOT NULL,
    currency CHAR(3) NOT NULL DEFAULT 'GHS',
    status ENUM('pending','success','failed','mismatch','duplicate') NOT NULL DEFAULT 'pending',
    accessCode VARCHAR(100),
    channel VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_payments_order (orderId),
    CONSTRAINT fk_payments_order FOREIGN KEY (orderId) REFERENCES orders(id) ON DELETE RESTRICT
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);

  await connection.query(`CREATE TABLE IF NOT EXISTS audit_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    actorId INT,
    action VARCHAR(100) NOT NULL,
    targetType VARCHAR(50),
    targetId VARCHAR(100),
    details JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_created (created_at)
  ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`);
};
