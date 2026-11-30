const Customer = require('../models/Customer');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { parseMonthQuery } = require('../utils/dates');
const { monthlyReport, customerMonth } = require('../services/billingService');
const { getPaging, pageMeta } = require('../utils/paginate');

const monthly = asyncHandler(async (req, res) => {
  const { year, month } = parseMonthQuery(req.query);
  const activeCustomers = await Customer.countDocuments({ vendorId: req.vendorId, isActive: true });
  const report = await monthlyReport(req.vendorId, year, month);
  sendSuccess(res, {
    year,
    month,
    activeCustomers,
    totalMilk: report.totals.totalQty,
    extraAmount: report.totals.extraAmount,
    paymentAmount: report.totals.paymentAmount,
    totalSales: report.totals.totalBill,
    totalOutstanding: report.totals.totalPayable,
  });
});

const monthlyCustomers = asyncHandler(async (req, res) => {
  const { year, month } = parseMonthQuery(req.query);
  const report = await monthlyReport(req.vendorId, year, month, req.query.q);
  const { page, limit, skip } = getPaging(req.query, 100);
  sendSuccess(
    res,
    { year, month, rows: report.rows.slice(skip, skip + limit), totals: report.totals },
    'OK',
    pageMeta(page, limit, report.rows.length)
  );
});

const customerReport = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ _id: req.params.customerId, vendorId: req.vendorId });
  if (!customer) throw new AppError('Customer not found', 404);
  const { year, month } = parseMonthQuery(req.query);
  const detail = await customerMonth(req.vendorId, customer._id, year, month);
  sendSuccess(res, { customer, ...detail });
});

module.exports = { monthly, monthlyCustomers, customerReport };
