import { Router } from 'express';
import { adminOnly } from '../middleware/auth.js';
import * as userService from '../services/userService.js';

export function userRoutes() {
  const router = Router();
  router.use(adminOnly);

  router.get('/', async (req, res) => {
    res.json(await userService.listUsers());
  });

  router.post('/', async (req, res) => {
    res.status(201).json(await userService.createUser(req.body));
  });

  router.put('/:id', async (req, res) => {
    res.json(await userService.updateUser(req.params.id, req.body, req.user));
  });

  router.delete('/:id', async (req, res) => {
    await userService.deleteUser(req.params.id, req.user);
    res.status(204).end();
  });

  return router;
}
