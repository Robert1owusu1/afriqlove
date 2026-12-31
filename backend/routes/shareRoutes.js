// What WhatsApp, Facebook and others read when someone shares a cloth. They do not run the website's code,
// so vercel.json sends only them here. People always get the normal website.
import express from 'express';
import sharp from 'sharp';
import { BRAND } from '../config/brand.js';
import { primaryFrontendUrl } from '../config/env.js';
import { validate } from '../middleware/validate.js';
import Product from '../models/productModel.js';
import { readImage } from '../services/storage.js';
import { escapeHtml } from '../utils/emailService.js';
import * as schema from '../validation/schemas.js';

const router = express.Router();
const params = schema.idParams;
const PLAIN_PICTURE = `${primaryFrontendUrl}/social-image.jpg`;

router.get('/product/:id', validate({ params }), async (req, res) => {
  const product = await Product.findById(req.valid.params.id);
  if (!product) return res.redirect(302, `${primaryFrontendUrl}/products`);
  const address = `${primaryFrontendUrl}/product/${product.id}`;
  const price = `GH₵ ${Number(product.price).toFixed(2)}`;
  const about = `${price}${product.stock === 0 ? ', sold out' : ''}. ${product.category} from ${BRAND.name}, ${BRAND.location}.`;
  const tags = {
    'og:type': 'product', 'og:site_name': BRAND.name, 'og:title': product.title, 'og:description': about, 'og:url': address,
    // The end of the address changes with the photo, so a new photo is not hidden behind an old copy.
    'og:image': `${primaryFrontendUrl}/api/share/product/${product.id}/photo.jpg?v=${encodeURIComponent(product.img.split('/').pop().slice(0, 12))}`,
    'og:image:type': 'image/jpeg', 'og:image:width': 1200, 'og:image:height': 630, 'og:image:alt': product.title,
    'product:price:amount': product.price, 'product:price:currency': 'GHS',
  };
  res.type('html').set('Cache-Control', 'public, max-age=600').send(`<!doctype html>
<html lang="en-GH"><head><meta charset="utf-8"><title>${escapeHtml(`${product.title} | ${BRAND.name}`)}</title>
<meta name="description" content="${escapeHtml(about)}"><link rel="canonical" href="${address}"><meta name="twitter:card" content="summary_large_image">
${Object.entries(tags).map(([name, value]) => `<meta property="${name}" content="${escapeHtml(value)}">`).join('\n')}
</head><body><h1>${escapeHtml(product.title)}</h1><p>${escapeHtml(about)}</p><p><a href="${address}">See this cloth</a></p></body></html>`);
});

// A JPG in the wide shape these apps show, because some of them cannot read the shop's own WebP photos.
router.get('/product/:id/photo.jpg', validate({ params }), async (req, res) => {
  const product = await Product.findById(req.valid.params.id);
  const [, folder, filename] = /^\/uploads\/(products)\/([\w-]+\.(?:webp|jpe?g|png|gif))$/i.exec(product?.img ?? '') ?? [];
  const image = folder && await readImage(folder, filename);
  if (!image) return res.redirect(302, product?.img.startsWith('https://') ? product.img : PLAIN_PICTURE);
  const picture = await sharp(image).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 80 }).toBuffer();
  res.type('jpg').set('Cache-Control', 'public, max-age=86400').send(picture);
});

// Tells Google about every cloth.
router.get('/sitemap.xml', async (req, res) => {
  const products = await Product.findAll({ limit: 5000 });
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${products.map(({ id }) => `  <url><loc>${primaryFrontendUrl}/product/${id}</loc></url>`).join('\n')}
</urlset>`);
});
export default router;
