import express, { Router } from 'express';
import { adminOnly } from '../middleware/auth.js';
import * as imageService from '../services/imageService.js';

export function imageRoutes() {
  const router = Router();

  // The body is the image file itself, e.g. Content-Type: image/jpeg
  const rawImage = express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: imageService.MAX_IMAGE_BYTES });

  router.post('/', adminOnly, rawImage, async (req, res) => {
    res.status(201).json(await imageService.saveImage(req.body, req.headers['content-type']));
  });

  router.get('/:id', async (req, res) => {
    const image = await imageService.getImage(req.params.id);
    // An image never changes once uploaded, so browsers may keep it for a year
    res.set({ 'Content-Type': image.contentType, 'Cache-Control': 'public, max-age=31536000, immutable' });
    res.send(image.data);
  });

  return router;
}
