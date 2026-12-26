import express from 'express';
import * as users from '../controllers/userController.js';
import { admin, protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import * as schema from '../validation/schemas.js';

export default (limiters) => {
  const router = express.Router();

  // Public
  router.post('/', limiters.register, validate({ body: schema.registerBody }), users.registerUser);
  router.post('/auth', limiters.login, validate({ body: schema.loginBody }), users.authUser);
  router.post('/logout', users.logoutUser);
  router.post('/forgot-password', limiters.passwordReset, validate({ body: schema.forgotPasswordBody }), users.forgotPassword);
  router.get('/reset-password/:token', limiters.resetToken, validate({ params: schema.resetTokenParams }), users.validateResetToken);
  router.post('/reset-password/:token', limiters.resetToken,
    validate({ params: schema.resetTokenParams, body: schema.resetPasswordBody }), users.resetPassword);

  // Logged-in user, own account only
  router.post('/verify-email', protect, limiters.emailCode, validate({ body: schema.verifyEmailBody }), users.verifyEmail);
  router.post('/resend-otp', protect, limiters.emailCode, validate({ body: schema.noBody }), users.resendOTP);
  router.get('/verification-status', protect, users.getVerificationStatus);
  router.get('/profile', protect, users.getUserProfile);
  router.put('/profile', protect, validate({ body: schema.profileBody }), users.updateUserProfile);
  router.put('/password', protect, limiters.credentials, validate({ body: schema.changePasswordBody }), users.changePassword);
  router.put('/email', protect, limiters.credentials, validate({ body: schema.changeEmailBody }), users.changeEmail);

  // Admin
  router.get('/', protect, admin, validate({ query: schema.usersQuery }), users.getUsers);
  router.get('/:id', protect, admin, validate({ params: schema.idParams }), users.getUserById);
  router.put('/:id', protect, admin, validate({ params: schema.idParams, body: schema.adminUserBody }), users.updateUser);
  router.delete('/:id', protect, admin, validate({ params: schema.idParams }), users.deleteUser);
  return router;
};
