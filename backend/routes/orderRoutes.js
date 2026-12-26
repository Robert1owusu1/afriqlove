import express from 'express';
import * as orders from '../controllers/orderController.js';
import { admin, protect } from '../middleware/authMiddleware.js';
import { cacheMiddleware } from '../middleware/cacheMiddleware.js';
import { validate } from '../middleware/validate.js';
import * as schema from '../validation/schemas.js';

export default (limiters) => {
  const router = express.Router();
  const params = schema.idParams;

  // Public: prices for a cart. Nothing is saved.
  router.post('/quote', validate({ body: schema.quoteBody }), orders.quoteOrder);

  router.use(protect);

  // Admin reports. Named routes come before /:id.
  router.get('/statistics', admin, cacheMiddleware(60), orders.getOrderStatistics);
  router.get('/analytics', admin, validate({ query: schema.analyticsQuery }), cacheMiddleware(300), orders.getSalesAnalytics);
  router.get('/top-products', admin, validate({ query: schema.topProductsQuery }), cacheMiddleware(300), orders.getTopProducts);

  // Customer. There is no route that lets a customer change an order or its payment.
  router.post('/', limiters.orders, validate({ body: schema.createOrderBody }), orders.createOrder);
  router.get('/myorders', orders.getMyOrders);
  router.get('/:id', validate({ params }), orders.getOrderById); // owner or admin

  // Admin
  router.get('/', admin, validate({ query: schema.ordersQuery }), orders.getOrders);
  router.put('/:id', admin, validate({ params, body: schema.updateOrderBody }), orders.updateOrder);
  router.put('/:id/deliver', admin, validate({ params }), orders.updateOrderToDelivered);
  router.delete('/:id', admin, validate({ params }), orders.deleteOrder);
  return router;
};
