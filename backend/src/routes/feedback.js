import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { adminOnly } from '../middleware/auth.js';
import * as feedbackService from '../services/feedbackService.js';

export function feedbackRoutes() {
  const router = Router();

  // Anyone may send feedback, so limit how often (stops spam)
  const limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    message: { message: 'Too much feedback from this connection. Please try again later.' },
  });

  router.post('/', limit, async (req, res) => {
    res.status(201).json(await feedbackService.createFeedback(req.body));
  });

  router.get('/', adminOnly, async (req, res) => {
    res.json(await feedbackService.listFeedback());
  });

  router.delete('/:id', adminOnly, async (req, res) => {
    await feedbackService.deleteFeedback(req.params.id);
    res.status(204).end();
  });

  return router;
}
