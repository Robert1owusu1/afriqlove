// FILE LOCATION: controllers/settingController.js
// DESCRIPTION: Controller functions for settings API endpoints

import Setting from '../models/settingModel.js';
import { clearCache } from '../middleware/cacheMiddleware.js';
import { recordAudit } from '../services/audit.js';
import { DEFAULT_FREE_FROM_CEDIS } from '../services/pricing.js';
import { HttpError } from '../utils/httpError.js';

// Map database keys back to frontend-friendly keys
const toFrontend = (settings) => ({
  siteName: settings.site_name || '',
  email: settings.admin_email || '',
  currency: settings.currency || 'GHS',
  taxRate: settings.tax_rate ?? 10,
  shippingCost: settings.shipping_cost ?? 5,
  deliveryFees: { freeFrom: DEFAULT_FREE_FROM_CEDIS, regions: {}, ...settings.delivery_fees },
  notifications: settings.notifications_enabled || false,
  emailNotifications: settings.email_notifications || false,
  orderAlerts: settings.order_alerts || false,
  lowStockAlert: settings.low_stock_threshold || 10,
  theme: settings.theme || 'light',
});

// @desc    Get all settings
// @route   GET /api/settings
// @access  Private/Admin
export const getSettings = async (req, res) => {
  res.json(toFrontend(await Setting.getAll()));
};

// @desc    Get single setting by key
// @route   GET /api/settings/:key
// @access  Private/Admin
export const getSetting = async (req, res) => {
  const { key } = req.valid.params;
  const value = await Setting.get(key);
  
  if (value === null) {
    throw new HttpError(404, 'Setting not found');
  }

  res.json({ [key]: value });
};

// @desc    Update settings
// @route   PUT /api/settings
// @access  Private/Admin
export const updateSettings = async (req, res) => {
  const settings = req.valid.body;

  // Map frontend keys to database keys with their types
  const settingsMap = {
    siteName: { key: 'site_name', type: 'string' },
    email: { key: 'admin_email', type: 'string' },
    currency: { key: 'currency', type: 'string' },
    taxRate: { key: 'tax_rate', type: 'number' },
    shippingCost: { key: 'shipping_cost', type: 'number' },
    deliveryFees: { key: 'delivery_fees', type: 'json' },
    notifications: { key: 'notifications_enabled', type: 'boolean' },
    emailNotifications: { key: 'email_notifications', type: 'boolean' },
    orderAlerts: { key: 'order_alerts', type: 'boolean' },
    lowStockAlert: { key: 'low_stock_threshold', type: 'number' },
    theme: { key: 'theme', type: 'string' }
  };

  const dbSettings = {};
  for (const [frontendKey, value] of Object.entries(settings)) {
    const mapping = settingsMap[frontendKey];
    if (mapping) {
      dbSettings[mapping.key] = { value, type: mapping.type };
    }
  }

  await Setting.updateMany(dbSettings);
  await recordAudit({ actorId: req.user.id, action: 'settings.updated', targetType: 'settings', details: { fields: Object.keys(settings), taxRate: settings.taxRate, shippingCost: settings.shippingCost } });

  // Clear cache after updating settings
  clearCache('settings');

  res.json({ 
    message: 'Settings updated successfully',
    settings: toFrontend(await Setting.getAll())
  });
};

// @desc    Delete setting
// @route   DELETE /api/settings/:key
// @access  Private/Admin
export const deleteSetting = async (req, res) => {
  const { key } = req.valid.params;
  const deleted = await Setting.delete(key);

  if (!deleted) {
    throw new HttpError(404, 'Setting not found');
  }

  await recordAudit({ actorId: req.user.id, action: 'settings.deleted', targetType: 'settings', targetId: key });
  // Clear cache
  clearCache('settings');

  res.json({ message: 'Setting deleted successfully' });
};