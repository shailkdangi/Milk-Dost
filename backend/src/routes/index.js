const express = require('express');
const validate = require('../middleware/validate');
const { protect, protectAdmin } = require('../middleware/auth');
const {
  authValidators,
  customerValidators,
  milkRateValidators,
  subscriptionValidators,
  deliveryValidators,
  ledgerValidators,
  billingValidators,
  settingsValidators,
} = require('../validators');

const auth = require('../controllers/authController');
const customers = require('../controllers/customerController');
const milkRates = require('../controllers/milkRateController');
const subscriptions = require('../controllers/subscriptionController');
const deliveries = require('../controllers/deliveryController');
const billing = require('../controllers/billingController');
const reports = require('../controllers/reportController');
const dashboard = require('../controllers/dashboardController');
const settings = require('../controllers/settingsController');
const admin = require('../controllers/adminController');
const ledger = require('../controllers/ledgerController');

const router = express.Router();

router.get('/health', async (req, res) => {
  const mongoose = require('mongoose');
  const connectDB = require('../config/db');
  let database = 'not_configured';
  if (process.env.MONGODB_URI) {
    try {
      await connectDB();
      database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
    } catch (error) {
      database = 'error';
    }
  }
  res.json({
    success: true,
    message: 'OK',
    data: { status: 'ok', service: 'milk-dost-api', database, time: new Date().toISOString() },
  });
});

router.get('/admin/vendors', protectAdmin, admin.listVendors);
router.put('/admin/vendors/:id', protectAdmin, admin.updateVendor);

router.post('/auth/register', authValidators.register, validate, auth.register);
router.post('/auth/login', authValidators.login, validate, auth.login);
router.post('/auth/refresh', authValidators.refresh, validate, auth.refresh);
router.get('/auth/me', protect, auth.me);
router.put('/auth/profile', protect, authValidators.profile, validate, auth.updateProfile);

router.get('/customers', protect, customerValidators.list, validate, customers.list);
router.post('/customers', protect, customerValidators.create, validate, customers.create);
router.get('/customers/:id', protect, customerValidators.id, validate, customers.getOne);
router.put('/customers/:id', protect, customerValidators.update, validate, customers.update);
router.delete('/customers/:id', protect, customerValidators.id, validate, customers.remove);

router.get('/milk-rates/history', protect, milkRates.history);
router.get('/milk-rates', protect, milkRates.list);
router.post('/milk-rates', protect, milkRateValidators.create, validate, milkRates.create);
router.put('/milk-rates/:id', protect, milkRateValidators.update, validate, milkRates.update);

router.get('/subscriptions', protect, subscriptions.list);
router.post('/subscriptions', protect, subscriptionValidators.create, validate, subscriptions.create);
router.put('/subscriptions/:id', protect, subscriptionValidators.update, validate, subscriptions.update);
router.post('/subscriptions/:id/pause', protect, subscriptionValidators.id, validate, subscriptions.pause);
router.post('/subscriptions/:id/resume', protect, subscriptionValidators.id, validate, subscriptions.resume);
router.post('/subscriptions/:id/cancel', protect, subscriptionValidators.id, validate, subscriptions.cancel);

router.get('/deliveries/today', protect, deliveries.today);
router.post('/deliveries', protect, deliveryValidators.create, validate, deliveries.create);
router.get('/deliveries', protect, deliveryValidators.list, validate, deliveries.list);
router.post('/deliveries/:id/complete', protect, deliveryValidators.complete, validate, deliveries.complete);
router.post('/deliveries/:id/skip', protect, deliveryValidators.skip, validate, deliveries.skip);
router.post('/extras', protect, ledgerValidators.extra, validate, ledger.createExtra);
router.post('/payments', protect, ledgerValidators.payment, validate, ledger.createPayment);

router.get('/billing/monthly', protect, billingValidators.month, validate, billing.monthly);
router.get('/billing/summary', protect, billingValidators.month, validate, billing.summary);
router.get('/billing/customer/:customerId', protect, billing.customerBill);
router.put('/billing/customer/:customerId', protect, billingValidators.adjustment, validate, billing.adjust);

router.get('/reports/monthly/customers', protect, billingValidators.month, validate, reports.monthlyCustomers);
router.get('/reports/monthly', protect, billingValidators.month, validate, reports.monthly);
router.get('/reports/customer/:customerId', protect, reports.customerReport);

router.get('/dashboard', protect, dashboard.dashboard);
router.get('/settings', protect, settings.getSettings);
router.put('/settings', protect, settingsValidators.update, validate, settings.updateSettings);

module.exports = router;
