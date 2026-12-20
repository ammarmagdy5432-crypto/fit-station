import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import { PRODUCTS_DIR } from './middleware/upload.js';
import { errorHandler } from './middleware/errorHandler.js';
import catalogRoutes from './routes/catalog.js';
import authRoutes from './routes/auth.js';
import orderRoutes from './routes/orders.js';
import subscriptionRoutes from './routes/subscriptions.js';
import adminAuthRoutes from './routes/adminAuth.js';
import adminRoutes from './routes/admin.js';

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  const allowedOrigins = env.clientOrigin
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  app.use(
    cors({
      origin: (origin, callback) => {
        const cleanOrigin = origin ? origin.replace(/\/+$/, '') : '';
        if (
          !origin ||
          allowedOrigins.includes(cleanOrigin) ||
          /^https:\/\/[a-z0-9-]*fit-station[a-z0-9-]*\.vercel\.app$/i.test(cleanOrigin) ||
          (env.nodeEnv !== 'production' && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(cleanOrigin))
        ) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Public product uploads (payment proofs are NEVER exposed statically; admin-only route serves them)
  app.use('/uploads/products', express.static(PRODUCTS_DIR));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'fit-station-api', timestamp: new Date().toISOString() });
  });

  app.use('/api/catalog', catalogRoutes);
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/orders', orderRoutes);
  app.use('/api/subscriptions', subscriptionRoutes);
  app.use('/api/admin/auth', authLimiter, adminAuthRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(errorHandler);
  return app;
}
