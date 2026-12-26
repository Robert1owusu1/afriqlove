// Database pool and transaction helper.
import mysql from 'mysql2/promise';
import { env, isLocalDatabase } from './env.js';

export const dbConfig = {
  host: env.DB_HOST,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  port: env.DB_PORT,
  // Hosted databases such as TiDB Cloud only accept encrypted connections.
  ...(env.DB_SSL && { ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true } }),
  // Safe only on this computer, where nobody can sit between the server and the database.
  ...(!env.DB_SSL && isLocalDatabase(env.DB_HOST) && { allowPublicKeyRetrieval: true }),
};

const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

// Runs work(connection) in a transaction: commits on success, rolls back on error.
export const withTransaction = async (work) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export default pool;
