import User from '../models/usersModel.js';
import { withTransaction } from '../config/db.js';
import { endSession, startSession } from '../utils/session.js';
import { HttpError } from '../utils/httpError.js';
import { recordAudit } from '../services/audit.js';
import {
  sendOTPEmail, sendWelcomeEmail, sendPasswordResetEmail, sendPasswordResetConfirmation, sendEmailChangedNotice,
} from '../utils/emailService.js';

// Email problems are logged but never change the response, which could reveal who has an account.
const sendQuietly = (name, sending) =>
  sending.catch((error) => console.error(`Could not send ${name} email: ${error.code ?? error.name}`));

const logIn = async (res, userId, rememberMe) => startSession(res, await User.findSession(userId), rememberMe);

const sendCode = async (user, address, pendingEmail) => {
  const code = await User.issueEmailCode(user.id, pendingEmail);
  if (!code) throw new HttpError(429, 'Too many codes or attempts. Please try again in an hour.');
  sendQuietly('verification', sendOTPEmail(address, user.firstName, code));
};

export const authUser = async (req, res) => {
  const { email, password, rememberMe } = req.valid.body;
  const user = await User.authenticate(email, password);
  if (!user) throw new HttpError(401, 'Invalid email or password');
  await logIn(res, user.id, rememberMe);
  res.json(user);
};

export const registerUser = async (req, res) => {
  const user = await User.create(req.valid.body);
  await sendCode(user, user.email);
  await logIn(res, user.id);
  res.status(201).json({ ...user, message: 'Account created. Please check your email for a verification code.' });
};

export const logoutUser = (req, res) => {
  endSession(res);
  res.json({ message: 'Logged out' });
};

export const forgotPassword = async (req, res) => {
  // The same answer is sent, without waiting, whether or not the account exists.
  res.json({ message: 'If an account exists for this email, a reset link will be sent.' });
  const user = await User.findByEmail(req.valid.body.email);
  if (user?.isActive) {
    sendQuietly('password reset', sendPasswordResetEmail(user.email, user.firstName, await User.createResetToken(user.id)));
  }
};

export const validateResetToken = async (req, res) => {
  if (!(await User.findByResetToken(req.valid.params.token))) throw new HttpError(400, 'Invalid or expired reset token');
  res.json({ valid: true });
};

export const resetPassword = async (req, res) => {
  const user = await User.resetPassword(req.valid.params.token, req.valid.body.password);
  if (!user) throw new HttpError(400, 'Invalid or expired reset token');
  await recordAudit({ actorId: user.id, action: 'user.password_reset', targetType: 'user', targetId: user.id });
  sendQuietly('password changed', sendPasswordResetConfirmation(user.email, user.firstName));
  res.json({ message: 'Your password has been changed. You can now log in.' });
};

export const verifyEmail = async (req, res) => {
  const before = await User.findById(req.user.id);
  const user = await User.verifyEmailCode(req.user.id, req.valid.body.otp);
  if (!user) throw new HttpError(400, 'That code is wrong or has expired');
  if (before.email !== user.email) {
    await recordAudit({ actorId: user.id, action: 'user.email_changed', targetType: 'user', targetId: user.id });
    sendQuietly('email changed', sendEmailChangedNotice(before.email, user.firstName));
  } else if (!before.isEmailVerified) {
    sendQuietly('welcome', sendWelcomeEmail(user.email, user.firstName));
  }
  res.json({ message: 'Email verified', isEmailVerified: true, email: user.email });
};

export const resendOTP = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (user.isEmailVerified && !user.pendingEmail) throw new HttpError(400, 'Your email is already verified');
  await sendCode(user, user.pendingEmail ?? user.email);
  res.json({ message: 'A new code has been sent' });
};

export const getVerificationStatus = async (req, res) => {
  res.json({ isEmailVerified: Boolean(req.user.isEmailVerified), attemptsRemaining: await User.codeAttemptsLeft(req.user.id) });
};

export const getUserProfile = async (req, res) => res.json(await User.findById(req.user.id));

export const updateUserProfile = async (req, res) => res.json(await User.updateProfile(req.user.id, req.valid.body));

const requirePassword = async (req) => {
  if (!(await User.checkPassword(req.user.id, req.valid.body.currentPassword))) {
    throw new HttpError(403, 'Your current password is wrong');
  }
};

export const changePassword = async (req, res) => {
  await requirePassword(req);
  await User.setPassword(req.user.id, req.valid.body.newPassword);
  await recordAudit({ actorId: req.user.id, action: 'user.password_changed', targetType: 'user', targetId: req.user.id });
  // Every other device is signed out; this one gets a new session.
  await logIn(res, req.user.id);
  sendQuietly('password changed', sendPasswordResetConfirmation(req.user.email, req.user.firstName));
  res.json({ message: 'Password changed' });
};

// The old address stays in use until the code sent to the new one is entered.
export const changeEmail = async (req, res) => {
  await requirePassword(req);
  const user = await User.findById(req.user.id);
  if (req.valid.body.newEmail === user.email) throw new HttpError(400, 'That is already your email address');
  await sendCode(user, req.valid.body.newEmail, req.valid.body.newEmail);
  res.json({ message: 'Enter the code we sent to your new address to finish the change', pendingEmail: req.valid.body.newEmail });
};

// ---- Admin ----

export const getUsers = async (req, res) => res.json(await User.findAll(req.valid.query));

export const getUserById = async (req, res) => {
  const user = await User.findById(req.valid.params.id);
  if (!user) throw new HttpError(404, 'User not found');
  res.json(user);
};

const changeAccess = async (req, targetId, changes, action) => {
  if (targetId === req.user.id) throw new HttpError(400, 'You cannot change your own access');
  const user = await User.findById(targetId);
  if (!user) throw new HttpError(404, 'User not found');
  await withTransaction(async (db) => {
    await User.updateByAdmin(db, targetId, changes);
    await recordAudit({ actorId: req.user.id, action, targetType: 'user', targetId, details: changes }, db);
  });
  return user;
};

export const updateUser = async (req, res) => {
  const { id } = req.valid.params;
  await changeAccess(req, id, req.valid.body, 'user.access_changed');
  res.json(await User.findById(id));
};

// Accounts are deactivated, never erased, so their orders are always kept.
export const deleteUser = async (req, res) => {
  const { id } = req.valid.params;
  const user = await User.findById(id);
  if (user?.role === 'admin') throw new HttpError(400, 'Remove the admin role before deactivating this account');
  await changeAccess(req, id, { isActive: false }, 'user.deactivated');
  res.json({ message: 'User deactivated' });
};
