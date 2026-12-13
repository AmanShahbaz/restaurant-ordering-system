import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as authService from '../services/authService.js';

export function authRoutes() {
  const router = Router();

  // Slows down password guessing: 20 failed attempts per 15 minutes per IP
  router.use(
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 20,
      skipSuccessfulRequests: true,
      message: { message: 'Too many attempts. Please try again later.' },
    })
  );

  router.post('/register', async (req, res) => {
    res.status(201).json(await authService.register(req.body));
  });

  router.post('/login', async (req, res) => {
    res.json(await authService.login(req.body));
  });

  return router;
}
