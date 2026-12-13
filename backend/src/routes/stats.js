import { Router } from 'express';
import { adminOnly } from '../middleware/auth.js';
import { getSalesStats } from '../services/statsService.js';

export function statsRoutes() {
  const router = Router();

  router.get('/sales', adminOnly, async (req, res) => {
    res.json(await getSalesStats());
  });

  return router;
}
