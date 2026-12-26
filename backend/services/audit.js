import pool from '../config/db.js';

// Records who did what. Pass ids and statuses only: no secrets, addresses or contact details.
export const recordAudit = async ({ actorId = null, action, targetType = null, targetId = null, details = null }, db = pool) => {
  await db.execute(
    'INSERT INTO audit_log (actorId, action, targetType, targetId, details) VALUES (?, ?, ?, ?, ?)',
    [actorId, action, targetType, targetId === null ? null : String(targetId), details && JSON.stringify(details)]);
};
