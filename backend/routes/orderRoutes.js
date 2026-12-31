import express from 'express';
import * as orders from '../controllers/orderController.js';
import { admin, knowUser, protect } from '../middleware/authMiddleware.js';
import { cacheMiddleware } from '../middleware/cacheMiddleware.js';
import { validate } from '../middleware/validate.js';
import * as schema from '../validation/schemas.js';

export default (limiters) => {
  const router = express.Router();
  const params = schema.idParams;
  const onlyAdmin = [protect, admin];

  // Public: prices for a cart. Nothing is saved.
  router.post('/quote', validate({ body: schema.quoteBody }), orders.quoteOrder);

  // Customer, with or without an account. There is no route that lets a customer change an order or its payment.
  router.post('/', limiters.orders, knowUser, validate({ body: schema.createOrderBody }), orders.createOrder);
  router.post('/find', limiters.findOrder, validate({ body: schema.findOrderBody }), orders.findGuestOrder);
  router.get('/myorders', protect, orders.getMyOrders);

  // Admin reports. Named routes come before /:id.
  router.get('/statistics', onlyAdmin, cacheMiddleware(60), orders.getOrderStatistics);
  router.get('/analytics', onlyAdmin, validate({ query: schema.analyticsQuery }), cacheMiddleware(300), orders.getSalesAnalytics);
  router.get('/top-products', onlyAdmin, validate({ query: schema.topProductsQuery }), cacheMiddleware(300), orders.getTopProducts);

  // The owner, a guest with the order's token, or an admin.
  router.get('/:id', knowUser, validate({ params }), orders.getOrderById);
  router.post('/:id/reviews', limiters.reviews, knowUser, validate({ params, body: schema.reviewBody }), orders.reviewItem);

  // Admin
  router.get('/', onlyAdmin, validate({ query: schema.ordersQuery }), orders.getOrders);
  router.put('/:id', onlyAdmin, validate({ params, body: schema.updateOrderBody }), orders.updateOrder);
  router.put('/:id/deliver', onlyAdmin, validate({ params }), orders.updateOrderToDelivered);
  router.delete('/:id', onlyAdmin, validate({ params }), orders.deleteOrder);
  return router;
};
