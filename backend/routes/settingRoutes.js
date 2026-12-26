import express from 'express';
import { admin, protect } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { deleteSetting, getSetting, getSettings, updateSettings } from '../controllers/settingController.js';
import { settingParams, settingsBody } from '../validation/schemas.js';

const router = express.Router();
router.use(protect, admin);
router.get('/', getSettings);
router.put('/', validate({ body: settingsBody }), updateSettings);
router.get('/:key', validate({ params: settingParams }), getSetting);
router.delete('/:key', validate({ params: settingParams }), deleteSetting);

export default router;
