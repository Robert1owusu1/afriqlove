// The code used two columns for "email verified" and two for the picture.
// isEmailVerified and profile_picture are now the only ones used. The old columns
// stay in the table, unused, so nothing is lost if this release is rolled back.
import { addColumns } from './helpers.js';

export const up = async (connection) => {
  const before = await addColumns(connection, 'users', {
    isEmailVerified: 'TINYINT(1) NOT NULL DEFAULT 0',
    emailVerifiedAt: 'DATETIME',
    // Email codes are stored as hashes. pendingEmail holds a new address until it is confirmed.
    emailCodeHash: 'VARCHAR(255)',
    emailCodeExpires: 'DATETIME',
    emailCodeAttempts: 'INT NOT NULL DEFAULT 0',
    emailCodesSent: 'INT NOT NULL DEFAULT 0',
    emailCodeWindowStart: 'DATETIME',
    pendingEmail: 'VARCHAR(255)',
    // Raising this number signs the user out everywhere.
    tokenVersion: 'INT NOT NULL DEFAULT 0',
  });

  if (before.has('is_email_verified')) {
    await connection.query('UPDATE users SET isEmailVerified = 1 WHERE is_email_verified = 1');
  } else if (!before.has('isEmailVerified')) {
    // Accounts from before verification existed have never been asked to verify.
    await connection.query('UPDATE users SET isEmailVerified = 1');
  }
  if (before.has('profileImage')) {
    await connection.query('UPDATE users SET profile_picture = profileImage WHERE profile_picture IS NULL AND profileImage IS NOT NULL');
  }
  // Codes stored as plain text by older versions must not stay readable.
  for (const column of ['email_verification_token', 'emailVerificationToken']) {
    if (before.has(column)) await connection.query('UPDATE users SET ?? = NULL', [column]);
  }
};
