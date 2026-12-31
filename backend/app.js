// Builds the Express app without starting it, so tests can use it too.
import express from 'express';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import passport from 'passport';
import { env } from './config/env.js';
import { configurePassport } from './config/passPort.js';
import { paystackWebhook } from './controllers/paymentController.js';
import { errorHandler, notFound } from './middleware/errorMidleware.js';
import { createLimiters } from './middleware/rateLimitMiddleware.js';
import { requireTrustedOrigin, setupSecurity } from './middleware/securityMiddleware.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import imageRoutes from './routes/imageRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import productRoutes from './routes/productRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import settingRoutes from './routes/settingRoutes.js';
import shareRoutes from './routes/shareRoutes.js';
import uploadRoutes from './routes/uploadRoute.js';
import userRoutes from './routes/userRoutes.js';

export const createApp = () => {
  const app = express();
  const limiters = createLimiters();

  // How many proxies to trust when reading the visitor's address. Too many would let visitors fake it.
  app.set('trust proxy', env.TRUST_PROXY_HOPS);
  app.disable('x-powered-by');
  app.use(compression());
  setupSecurity(app);

  app.get('/health', (req, res) => res.json({ status: 'OK' }));

  // Before the JSON parser: the signature covers the exact bytes Paystack sent.
  // Before the origin check: Paystack is not a browser and proves itself with that signature.
  app.post('/api/payments/paystack-webhook', express.raw({ type: '*/*', limit: '200kb' }), paystackWebhook);

  app.use('/uploads', imageRoutes);

  // Counted apart, so visitor numbers never use up the requests a customer needs for shopping.
  app.use('/api/report', reportRoutes(limiters));

  app.use('/api', limiters.api, requireTrustedOrigin);
  app.use(cookieParser());
  app.use(express.json({ limit: '100kb' }));

  configurePassport();
  app.use(passport.initialize());

  app.use('/api/auth', authRoutes(limiters));
  app.use('/api/users', userRoutes(limiters));
  app.use('/api/products', productRoutes);
  app.use('/api/orders', orderRoutes(limiters));
  app.use('/api/payments', paymentRoutes(limiters));
  app.use('/api/settings', settingRoutes);
  app.use('/api/share', shareRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/profile', profileRoutes(limiters));
  app.use('/api/upload', uploadRoutes(limiters));

  app.use(notFound);
  app.use(errorHandler);
  return app;
};
