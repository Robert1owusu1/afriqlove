// Reads one image into memory, checks its real content and re-encodes it.
import crypto from 'crypto';
import multer from 'multer';
import sharp from 'sharp';
import { HttpError } from '../utils/httpError.js';

const FORMATS = new Set(['jpeg', 'png', 'webp', 'gif']);
const MAX_BYTES = 5 * 1024 * 1024;
const MAX_PIXELS = 25_000_000;

export const receiveImage = (field) =>
  multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_BYTES, files: 1, fields: 0 } }).single(field);

// Re-encoding drops anything hidden in the file, including location data from phones.
export const processImage = async (file, maxSide) => {
  if (!file) throw new HttpError(400, 'Choose an image to upload');
  const invalid = new HttpError(400, 'The file must be a JPG, PNG, GIF or WebP image');
  try {
    const { format } = await sharp(file.buffer, { limitInputPixels: MAX_PIXELS }).metadata();
    if (!FORMATS.has(format)) throw invalid;
    const buffer = await sharp(file.buffer, { limitInputPixels: MAX_PIXELS })
      .rotate()
      .resize({ width: maxSide, height: maxSide, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    return { buffer, filename: `${crypto.randomUUID()}.webp` };
  } catch {
    throw invalid;
  }
};
