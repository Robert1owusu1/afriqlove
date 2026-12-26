// All user queries. Column names are fixed here and never come from a request.
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import pool from '../config/db.js';
import { env } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

// Slow on purpose, to make stolen hashes hard to crack. Only the automated tests use a cheaper setting.
export const bcryptRounds = (nodeEnv) => (nodeEnv === 'test' ? 4 : 12);
const BCRYPT_ROUNDS = bcryptRounds(env.NODE_ENV);
const PUBLIC_COLUMNS = `id, firstName, lastName, email, phone, address, city, state, zipCode, country,
  role, isActive, isEmailVerified, pendingEmail, profile_picture, last_login, created_at, updated_at`;
const PROFILE_COLUMNS = ['firstName', 'lastName', 'phone', 'address', 'city', 'state', 'zipCode', 'country'];
const ADMIN_COLUMNS = ['role', 'isActive'];

// Compared against when no account matches, so both cases take the same time.
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), BCRYPT_ROUNDS);

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
// Six digits are easy to guess from a plain hash, so the hash is keyed.
const hashCode = (userId, code) =>
  crypto.createHmac('sha256', env.JWT_SECRET).update(`email-code:${userId}:${code}`).digest('hex');

const toUser = (row) => ({
  id: row.id,
  firstName: row.firstName,
  lastName: row.lastName,
  email: row.email,
  phone: row.phone,
  address: row.address,
  city: row.city,
  state: row.state,
  zipCode: row.zipCode,
  country: row.country,
  role: row.role,
  isAdmin: row.role === 'admin',
  isActive: Boolean(row.isActive),
  isEmailVerified: Boolean(row.isEmailVerified),
  pendingEmail: row.pendingEmail ?? null,
  profilePicture: row.profile_picture ?? null,
  lastLogin: row.last_login,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const updateColumns = async (db, id, allowed, data) => {
  const columns = allowed.filter((column) => data[column] !== undefined);
  if (columns.length === 0) return;
  await db.execute(
    `UPDATE users SET ${columns.map((column) => `${column} = ?`).join(', ')} WHERE id = ?`,
    [...columns.map((column) => data[column]), id]
  );
};

const User = {
  async findAll({ limit, offset, role, isActive, search }) {
    const where = [];
    const params = [];
    if (role) { where.push('role = ?'); params.push(role); }
    if (isActive !== undefined) { where.push('isActive = ?'); params.push(isActive ? 1 : 0); }
    if (search) {
      where.push('(firstName LIKE ? OR lastName LIKE ? OR email LIKE ?)');
      params.push(...Array(3).fill(`%${search}%`));
    }
    const [rows] = await pool.query(
      `SELECT ${PUBLIC_COLUMNS} FROM users ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, limit, offset]
    );
    return rows.map(toUser);
  },

  async findById(id) {
    const [rows] = await pool.execute(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`, [id]);
    return rows[0] ? toUser(rows[0]) : null;
  },

  async findByEmail(email) {
    const [rows] = await pool.execute(`SELECT ${PUBLIC_COLUMNS} FROM users WHERE email = ?`, [email.trim().toLowerCase()]);
    return rows[0] ? toUser(rows[0]) : null;
  },

  // Used on every authenticated request.
  async findSession(id) {
    const [rows] = await pool.execute(
      'SELECT id, email, firstName, role, isActive, isEmailVerified, tokenVersion FROM users WHERE id = ?', [id]);
    return rows[0] ?? null;
  },

  async create({ firstName, lastName, email, password, role = 'customer', isEmailVerified = false }) {
    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    try {
      const [result] = await pool.execute(
        `INSERT INTO users (firstName, lastName, email, password, role, isActive, isEmailVerified)
         VALUES (?, ?, ?, ?, ?, 1, ?)`,
        [firstName, lastName, email.trim().toLowerCase(), hash, role, isEmailVerified ? 1 : 0]
      );
      return await User.findById(result.insertId);
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') throw new HttpError(400, 'An account with this email already exists');
      throw error;
    }
  },

  async authenticate(email, password) {
    const [rows] = await pool.execute('SELECT id, password, isActive FROM users WHERE email = ?', [email]);
    const matches = await bcrypt.compare(password, rows[0]?.password.startsWith('$2') ? rows[0].password : DUMMY_HASH);
    if (!rows[0] || !matches || !rows[0].isActive) return null;
    await pool.execute('UPDATE users SET last_login = NOW() WHERE id = ?', [rows[0].id]);
    return User.findById(rows[0].id);
  },

  async checkPassword(id, password) {
    const [rows] = await pool.execute('SELECT password FROM users WHERE id = ?', [id]);
    return Boolean(rows[0]?.password.startsWith('$2')) && bcrypt.compare(password, rows[0].password);
  },

  async updateProfile(id, data) {
    await updateColumns(pool, id, PROFILE_COLUMNS, data);
    return User.findById(id);
  },

  // Role and status changes also sign the user out everywhere.
  async updateByAdmin(db, id, data) {
    await updateColumns(db, id, ADMIN_COLUMNS, data);
    await db.execute('UPDATE users SET tokenVersion = tokenVersion + 1 WHERE id = ?', [id]);
  },

  async setPassword(id, password) {
    await pool.execute(
      `UPDATE users SET password = ?, tokenVersion = tokenVersion + 1,
       reset_password_token = NULL, reset_password_expire = NULL WHERE id = ?`,
      [await bcrypt.hash(password, BCRYPT_ROUNDS), id]);
  },

  async updateProfilePicture(id, path) {
    await pool.execute('UPDATE users SET profile_picture = ? WHERE id = ?', [path, id]);
  },

  // ---- Email codes ----

  // Saves a new code and returns it, or null when too many were sent or tried in the
  // last hour. A new code does not reset the attempt count.
  async issueEmailCode(id, pendingEmail) {
    await pool.execute(
      `UPDATE users SET emailCodeAttempts = 0, emailCodesSent = 0, emailCodeWindowStart = NOW()
       WHERE id = ? AND (emailCodeWindowStart IS NULL OR emailCodeWindowStart < DATE_SUB(NOW(), INTERVAL 1 HOUR))`, [id]);
    const code = crypto.randomInt(0, 1000000).toString().padStart(6, '0');
    const [result] = await pool.execute(
      `UPDATE users SET emailCodeHash = ?, emailCodeExpires = DATE_ADD(NOW(), INTERVAL ? MINUTE),
         emailCodesSent = emailCodesSent + 1, pendingEmail = COALESCE(?, pendingEmail)
       WHERE id = ? AND emailCodesSent < 5 AND emailCodeAttempts < ?`,
      [hashCode(id, code), env.OTP_EXPIRY_MINUTES, pendingEmail ?? null, id, env.MAX_OTP_ATTEMPTS]);
    return result.affectedRows === 1 ? code : null;
  },

  // Each try is counted before the code is compared, so parallel guesses cannot beat the limit.
  async verifyEmailCode(id, code) {
    const [counted] = await pool.execute(
      `UPDATE users SET emailCodeAttempts = emailCodeAttempts + 1
       WHERE id = ? AND emailCodeHash IS NOT NULL AND emailCodeExpires > NOW() AND emailCodeAttempts < ?`,
      [id, env.MAX_OTP_ATTEMPTS]);
    if (counted.affectedRows !== 1) return null;
    try {
      const [used] = await pool.execute(
        `UPDATE users SET email = COALESCE(pendingEmail, email), pendingEmail = NULL, isEmailVerified = 1,
           emailVerifiedAt = NOW(), emailCodeHash = NULL, emailCodeExpires = NULL,
           emailCodeAttempts = 0, emailCodesSent = 0, emailCodeWindowStart = NULL,
           reset_password_token = NULL, reset_password_expire = NULL
         WHERE id = ? AND emailCodeHash = ?`, [id, hashCode(id, code)]);
      return used.affectedRows === 1 ? User.findById(id) : null;
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') throw new HttpError(400, 'This email address cannot be used');
      throw error;
    }
  },

  async codeAttemptsLeft(id) {
    const [rows] = await pool.execute('SELECT emailCodeAttempts FROM users WHERE id = ?', [id]);
    return Math.max(0, env.MAX_OTP_ATTEMPTS - (rows[0]?.emailCodeAttempts ?? 0));
  },

  // ---- Password reset ----

  async createResetToken(id) {
    const token = crypto.randomBytes(32).toString('hex');
    await pool.execute(
      `UPDATE users SET reset_password_token = ?, reset_password_expire = DATE_ADD(NOW(), INTERVAL 1 HOUR) WHERE id = ?`,
      [sha256(token), id]);
    return token;
  },

  async findByResetToken(token) {
    const [rows] = await pool.execute(
      `SELECT ${PUBLIC_COLUMNS} FROM users
       WHERE reset_password_token = ? AND reset_password_expire > NOW() AND isActive = 1`, [sha256(token)]);
    return rows[0] ? toUser(rows[0]) : null;
  },

  // Uses the token and changes the password in one statement, so a token works only once.
  // The link proves who owns the address. If nobody had proved it before, whoever made the
  // account may be someone else, so their Google or Facebook login is removed.
  async resetPassword(token, password) {
    const user = await User.findByResetToken(token);
    if (!user) return null;
    const [result] = await pool.execute(
      `UPDATE users SET password = ?, tokenVersion = tokenVersion + 1,
         googleId = IF(isEmailVerified = 1, googleId, NULL), facebookId = IF(isEmailVerified = 1, facebookId, NULL),
         isEmailVerified = 1, pendingEmail = NULL, emailCodeHash = NULL,
         reset_password_token = NULL, reset_password_expire = NULL
       WHERE id = ? AND reset_password_token = ? AND reset_password_expire > NOW()`,
      [await bcrypt.hash(password, BCRYPT_ROUNDS), user.id, sha256(token)]);
    return result.affectedRows === 1 ? user : null;
  },
};

export default User;
