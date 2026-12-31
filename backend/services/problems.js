// Remembers what went wrong and emails the shop about it, so nobody has to wait for a customer to complain.
import crypto from 'crypto';
import pool from '../config/db.js';
import Setting from '../models/settingModel.js';
import { env } from '../config/env.js';
import { sendProblemAlert } from '../utils/emailService.js';

const EMAILS_PER_DAY = 10;
const KEEP = 200;

// Links in emails carry secrets, and messages can quote what a customer typed. None of that is kept.
export const tidy = (text, max) => String(text ?? '')
  .replace(/[?#]\S*/g, '')
  .replace(/\/reset-password\/[^\s/]+/g, '/reset-password/…')
  .replace(/[^\s@"'<>]+@[^\s@"'<>]+/g, '[email]')
  .replace(/\+?\d[\d ()-]{8,}\d/g, '[number]')
  .replace(/[A-Za-z0-9_-]{32,}/g, '[code]')
  .replace(/\s+/g, ' ').trim().slice(0, max);

const save = async ({ source, message, place }) => {
  const fingerprint = crypto.createHash('sha256').update(`${source}\n${message.replace(/\d+/g, '0')}\n${place.replace(/\d+/g, '0')}`).digest('hex');
  await pool.execute(
    `INSERT INTO problems (fingerprint, source, message, place) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE times = times + 1, lastSeen = NOW(), message = VALUES(message)`, [fingerprint, source, message, place]);

  // One email a day for the same problem, and never more than ten a day in total.
  const [[{ sent }]] = await pool.query('SELECT COUNT(*) AS sent FROM problems WHERE emailedAt > DATE_SUB(NOW(), INTERVAL 1 DAY)');
  if (sent >= EMAILS_PER_DAY) return;
  const [claimed] = await pool.execute(
    'UPDATE problems SET emailedAt = NOW() WHERE fingerprint = ? AND (emailedAt IS NULL OR emailedAt < DATE_SUB(NOW(), INTERVAL 1 DAY))', [fingerprint]);
  if (claimed.affectedRows === 0) return;
  const to = (await Setting.getAll()).admin_email || env.EMAIL_USER;
  if (to) await sendProblemAlert(to, { source, message, place });
};

// Never throws and never makes the customer wait.
export const reportProblem = ({ source, message, place = '' }) =>
  save({ source, message: tidy(message, 500) || 'Unknown problem', place: tidy(place, 200) })
    .catch((error) => console.error(`Could not report a problem: ${error.code ?? error.name}`));

export const listProblems = async () => {
  const [rows] = await pool.query(`SELECT * FROM problems ORDER BY lastSeen DESC LIMIT ${KEEP}`);
  return rows.map(({ emailedAt, ...row }) => ({ ...row, id: row.fingerprint, emailed: Boolean(emailedAt) }));
};
export const clearProblems = () => pool.query('DELETE FROM problems');
export const removeOldRecords = async () => {
  await pool.query('DELETE FROM problems WHERE lastSeen < DATE_SUB(NOW(), INTERVAL 90 DAY)');
  await pool.query('DELETE FROM visit_steps WHERE day < DATE_SUB(CURDATE(), INTERVAL 400 DAY)');
  await pool.query('DELETE FROM stock_holds WHERE expiresAt < NOW()');
};
