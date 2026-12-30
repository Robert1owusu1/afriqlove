import helmet from 'helmet';
import cors from 'cors';
import { env, primaryFrontendUrl } from '../config/env.js';
import { HttpError } from '../utils/httpError.js';

const allowedOrigins = new Set(env.FRONTEND_URL);

export const setupSecurity = (app) => {
  // Only our exact sites may read responses. Others get no CORS headers.
  app.use(cors({
    origin: (origin, done) => done(null, Boolean(origin) && allowedOrigins.has(origin)),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type'],
  }));
  // The API returns JSON and images, so pages, scripts and frames are all blocked.
  app.use(helmet({
    contentSecurityPolicy: { useDefaults: false, directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }));
};

// CSRF protection: browsers always send Origin on requests that change data, and a page cannot fake it.
export const requireTrustedOrigin = (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (!allowedOrigins.has(req.get('origin'))) {
    throw new HttpError(403, `This address cannot take orders or sign you in. Please open the shop at ${primaryFrontendUrl}`);
  }
  next();
};
