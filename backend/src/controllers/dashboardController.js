const Customer = require('../models/Customer');
const Delivery = require('../models/Delivery');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { todayISO, kolkataParts } = require('../utils/dates');
const { monthlyReport } = require('../services/billingService');
const { round2 } = require('../utils/haversine');

const dashboard = asyncHandler(async (req, res) => {
  const today = todayISO();
  const { year, month } = kolkataParts();
  const [activeCustomers, todayDeliveries, monthReport] = await Promise.all([
    Customer.countDocuments({ vendorId: req.vendorId, isActive: true }),
    Delivery.find({ vendorId: req.vendorId, date: today }).lean(),
    monthlyReport(req.vendorId, year, month),
  ]);

  const pending = todayDeliveries.filter((item) => item.status === 'pending').length;
  const completed = todayDeliveries.filter((item) => item.status === 'completed').length;
  const skipped = todayDeliveries.filter((item) => item.status === 'skipped').length;
  const todayMilk = round2(
    todayDeliveries
      .filter((item) => item.status === 'completed')
      .reduce((sum, item) => sum + (item.deliveredQuantity || 0), 0)
  );
  const todayExpected = round2(
    todayDeliveries
      .filter((item) => item.status !== 'skipped')
      .reduce((sum, item) => sum + (item.expectedQuantity || 0), 0)
  );

  sendSuccess(res, {
    date: today,
    year,
    month,
    activeCustomers,
    todayMilk,
    todayExpected,
    pendingDeliveries: pending,
    completedDeliveries: completed,
    skippedDeliveries: skipped,
    monthSales: monthReport.totals.totalBill,
    monthOutstanding: monthReport.totals.totalPayable,
  });
});

module.exports = { dashboard };
