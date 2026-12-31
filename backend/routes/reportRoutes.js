// The website reports visits and problems here. Nothing is sent back, and nothing personal is saved.
import express from 'express';
import { requireTrustedOrigin } from '../middleware/securityMiddleware.js';
import { validate } from '../middleware/validate.js';
import { reportProblem } from '../services/problems.js';
import { saveStep } from '../services/visits.js';
import * as schema from '../validation/schemas.js';

const ROBOT = /bot|crawl|spider|headless|preview|lighthouse/i;

export default (limiters) => {
  const router = express.Router();
  router.use(requireTrustedOrigin, express.json({ limit: '5kb' }));

  router.post('/visit', limiters.visits, validate({ body: schema.visitBody }), async (req, res) => {
    if (!ROBOT.test(req.get('user-agent') ?? '')) await saveStep(req.valid.body);
    res.sendStatus(204);
  });
  router.post('/problem', limiters.problems, validate({ body: schema.problemBody }), (req, res) => {
    if (!ROBOT.test(req.get('user-agent') ?? '')) reportProblem({ source: 'website', ...req.valid.body });
    res.sendStatus(204);
  });
  return router;
};
