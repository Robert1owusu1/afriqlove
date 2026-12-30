// Shows uploaded images. Every upload gets a new name, so browsers may keep a copy for good.
import express from 'express';
import { readImage } from '../services/storage.js';
import { HttpError } from '../utils/httpError.js';

const FOLDERS = new Set(['products', 'profiles']);
const FILENAME = /^[\w-]{1,100}\.(webp|jpe?g|png|gif)$/i;

const router = express.Router();
router.get('/:folder/:filename', async (req, res) => {
  const { folder, filename } = req.params;
  const image = FOLDERS.has(folder) && FILENAME.test(filename) ? await readImage(folder, filename) : null;
  if (!image) throw new HttpError(404, 'Not found');
  res.type(filename.split('.').pop().toLowerCase()).set('Cache-Control', 'public, max-age=31536000, immutable').send(image);
});
export default router;
