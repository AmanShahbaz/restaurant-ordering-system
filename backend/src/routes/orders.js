import { Router } from 'express';
import { customerOnly, staffOnly } from '../middleware/auth.js';
import * as orderService from '../services/orderService.js';

export function orderRoutes() {
  const router = Router();

  router.get('/mine', customerOnly, async (req, res) => {
    res.json(await orderService.listCustomerOrders(req.user.id));
  });

  router.get('/', staffOnly, async (req, res) => {
    res.json(await orderService.listAllOrders());
  });

  router.post('/', customerOnly, async (req, res) => {
    res.status(201).json(await orderService.createOrder(req.body, req.user));
  });

  router.patch('/:id/status', staffOnly, async (req, res) => {
    res.json(await orderService.updateStatus(req.params.id, req.body?.status));
  });

  router.patch('/:id/cancel', customerOnly, async (req, res) => {
    res.json(await orderService.cancelOwnOrder(req.params.id, req.user));
  });

  return router;
}
