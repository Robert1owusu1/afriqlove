import Product from '../models/productModel.js';
import Review from '../models/reviewModel.js';
import { recordAudit } from '../services/audit.js';
import { HttpError } from '../utils/httpError.js';

const audit = (req, action, targetId, details) =>
  recordAudit({ actorId: req.user.id, action, targetType: 'product', targetId, details });

const findOr404 = async (id) => {
  const product = await Product.findById(id);
  if (!product) throw new HttpError(404, 'Product not found');
  return product;
};

export const getProducts = async (req, res) => {
  const { includeCount, limit = 100, ...options } = req.valid.query;
  const products = await Product.findAll({ ...options, limit });
  if (includeCount !== 'true') return res.json(products);
  const total = await Product.count(options);
  res.json({ products, pagination: { total, limit, offset: options.offset, hasMore: options.offset + products.length < total } });
};

export const getProductById = async (req, res) => res.json(await findOr404(req.valid.params.id));

export const getProductReviews = async (req, res) => res.json(await Review.publishedFor(req.valid.params.id));

export const getProductsByCategory = async (req, res) =>
  res.json(await Product.findAll({ ...req.valid.query, category: req.valid.params.category }));

export const getFeaturedProducts = async (req, res) =>
  res.json(await Product.findAll({ limit: 10, ...req.valid.query, featured: true }));

export const getTrendingProducts = async (req, res) => res.json(await Product.findTrending(req.valid.query));

export const getCategories = async (req, res) => res.json(await Product.getCategories());

export const createProduct = async (req, res) => {
  const product = await Product.create(req.valid.body);
  await audit(req, 'product.created', product.id);
  res.status(201).json(product);
};

export const updateProduct = async (req, res) => {
  const { id } = req.valid.params;
  const before = await findOr404(id);
  const product = await Product.update(id, req.valid.body);
  await audit(req, 'product.updated', id, {
    fields: Object.keys(req.valid.body), priceBefore: before.price, priceAfter: product.price,
  });
  res.json(product);
};

export const deleteProduct = async (req, res) => {
  const { id } = req.valid.params;
  await findOr404(id);
  await Product.delete(id);
  await audit(req, 'product.deleted', id);
  res.json({ message: 'Product removed successfully' });
};
