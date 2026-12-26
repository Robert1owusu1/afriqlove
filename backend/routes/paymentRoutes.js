import express from 'express';
import { initializePayment, verifyPayment } from '../controllers/paymentController.js';
import { protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import * as schema from '../validation/schemas.js';

// The webhook is registered in app.js, because it needs the raw request body.
export default (limiters) => {
  const router = express.Router();
  router.use(protect, limiters.payments);
  router.post('/initialize', validate({ body: schema.initializePaymentBody }), initializePayment);
  router.post('/verify', validate({ body: schema.verifyPaymentBody }), verifyPayment);
  return router;
};
