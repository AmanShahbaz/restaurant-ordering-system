// Builds the Express app. Kept apart from server.js so that the tests can use
// the app without opening a port.
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { authRoutes } from './routes/auth.js';
import { categoryRoutes } from './routes/categories.js';
import { menuRoutes } from './routes/menu.js';
import { orderRoutes } from './routes/orders.js';
import { userRoutes } from './routes/users.js';
import { imageRoutes } from './routes/images.js';
import { feedbackRoutes } from './routes/feedback.js';
import { statsRoutes } from './routes/stats.js';
import { notFound, errorHandler } from './middleware/errors.js';

export function createApp() {
  const app = express();
  // The frontend web server sits in front of the API in Docker and passes on the visitor's IP
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(express.json({ limit: '50kb' }));

  app.get('/api/health', (req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({ status: connected ? 'ok' : 'database unavailable' });
  });

  app.use('/api/auth', authRoutes());
  app.use('/api/categories', categoryRoutes());
  app.use('/api/menu', menuRoutes());
  app.use('/api/orders', orderRoutes());
  app.use('/api/users', userRoutes());
  app.use('/api/images', imageRoutes());
  app.use('/api/feedback', feedbackRoutes());
  app.use('/api/stats', statsRoutes());

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
