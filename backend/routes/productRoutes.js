import express from 'express';
import * as products from '../controllers/productController.js';
import { admin, protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import * as schema from '../validation/schemas.js';

const router = express.Router();
const query = schema.productsQuery;

// Public. Named routes come before /:id.
router.get('/', validate({ query }), products.getProducts);
router.get('/categories/list', products.getCategories);
router.get('/featured', validate({ query }), products.getFeaturedProducts);
router.get('/trending', validate({ query }), products.getTrendingProducts);
router.get('/category/:category', validate({ params: schema.categoryParams, query }), products.getProductsByCategory);
router.get('/:id', validate({ params: schema.idParams }), products.getProductById);
router.get('/:id/reviews', validate({ params: schema.idParams }), products.getProductReviews);

// Admin
router.post('/', protect, admin, validate({ body: schema.createProductBody }), products.createProduct);
router.put('/:id', protect, admin, validate({ params: schema.idParams, body: schema.updateProductBody }), products.updateProduct);
router.delete('/:id', protect, admin, validate({ params: schema.idParams }), products.deleteProduct);

export default router;
