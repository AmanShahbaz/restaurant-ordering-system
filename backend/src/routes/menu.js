import { Router } from 'express';
import { adminOnly } from '../middleware/auth.js';
import * as menuService from '../services/menuService.js';

export function menuRoutes() {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await menuService.listMenu());
  });

  router.post('/', adminOnly, async (req, res) => {
    res.status(201).json(await menuService.createMenuItem(req.body));
  });

  router.put('/:id', adminOnly, async (req, res) => {
    res.json(await menuService.updateMenuItem(req.params.id, req.body));
  });

  router.delete('/:id', adminOnly, async (req, res) => {
    await menuService.deleteMenuItem(req.params.id);
    res.status(204).end();
  });

  return router;
}
