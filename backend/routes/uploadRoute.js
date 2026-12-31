import express from 'express';
import { z } from 'zod';
import { admin, protect } from '../middleware/authMiddleware.js';
import { processImage, receiveImage } from '../middleware/uploadMidleware.js';
import { validate } from '../middleware/validate.js';
import { recordAudit } from '../services/audit.js';
import { deleteImage, saveImage } from '../services/storage.js';

const params = z.strictObject({ filename: z.string().regex(/^[\w-]{1,100}\.(webp|jpe?g|png|gif)$/i) });

export default (limiters) => {
  const router = express.Router();
  router.use(protect, admin);

  router.post('/', limiters.productPhotos, receiveImage('image'), async (req, res) => {
    const { buffer, filename } = await processImage(req.file, 1600);
    const image = await saveImage('products', filename, buffer);
    res.json({ message: 'Image uploaded successfully', image, filename, size: buffer.length, mimetype: 'image/webp' });
  });

  router.delete('/:filename', validate({ params }), async (req, res) => {
    const { filename } = req.valid.params;
    await deleteImage('products', filename);
    await recordAudit({ actorId: req.user.id, action: 'image.deleted', targetType: 'image', targetId: filename });
    res.json({ message: 'Image deleted successfully', filename });
  });
  return router;
};
