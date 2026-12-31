// Shop admin only: setup checks, discount codes, reviews, visitor numbers and problems.
import express from 'express';
import Discount from '../models/discountModel.js';
import Review from '../models/reviewModel.js';
import { admin, protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { recordAudit } from '../services/audit.js';
import { clearProblems, listProblems } from '../services/problems.js';
import { setupReport, testEmail, testPhotos } from '../services/setup.js';
import { visitReport } from '../services/visits.js';
import { HttpError } from '../utils/httpError.js';
import * as schema from '../validation/schemas.js';

const router = express.Router();
const params = schema.idParams;
router.use(protect, admin);

router.get('/setup', async (req, res) => res.json(await setupReport()));
router.post('/setup/photos', async (req, res) => {
  await testPhotos();
  res.json({ message: 'It works. A test photo was saved, opened and removed.' });
});
router.post('/setup/email', async (req, res) => {
  const to = await testEmail();
  res.json({ message: `A test email is on its way to ${to}. Look in spam too.` });
});

router.get('/discounts', async (req, res) => res.json(await Discount.findAll()));
router.post('/discounts', validate({ body: schema.discountBody }), async (req, res) => {
  if (await Discount.findByCode(req.valid.body.code)) {
    throw new HttpError(409, 'This code already exists', [{ field: 'code', message: 'This code already exists' }]);
  }
  const discount = await Discount.create(req.valid.body);
  await recordAudit({ actorId: req.user.id, action: 'discount.created', targetType: 'discount', targetId: discount.id, details: { kind: discount.kind, value: discount.value } });
  res.status(201).json(discount);
});
// Codes are switched off, never deleted: old orders still name them.
router.put('/discounts/:id', validate({ params, body: schema.activeBody }), async (req, res) => {
  const { id } = req.valid.params;
  const discount = await Discount.setActive(id, req.valid.body.active);
  if (!discount) throw new HttpError(404, 'Discount code not found');
  await recordAudit({ actorId: req.user.id, action: 'discount.updated', targetType: 'discount', targetId: id, details: req.valid.body });
  res.json(discount);
});

router.get('/reviews', async (req, res) => res.json(await Review.findAll()));
// A review can be shown or hidden, but nobody can change its words or stars.
router.put('/reviews/:id', validate({ params, body: schema.reviewStatusBody }), async (req, res) => {
  const review = await Review.findById(req.valid.params.id);
  if (!review) throw new HttpError(404, 'Review not found');
  await Review.setStatus(review, req.valid.body.status);
  await recordAudit({ actorId: req.user.id, action: 'review.status_changed', targetType: 'review', targetId: review.id, details: req.valid.body });
  res.json({ message: 'Review updated' });
});

router.get('/visits', validate({ query: schema.visitsQuery }), async (req, res) => res.json(await visitReport(req.valid.query.days)));

router.get('/problems', async (req, res) => res.json(await listProblems()));
router.delete('/problems', async (req, res) => {
  await clearProblems();
  res.json({ message: 'The list is empty' });
});
export default router;
