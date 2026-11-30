const Customer = require('../models/Customer');
const Invoice = require('../models/Invoice');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { parseMonthQuery } = require('../utils/dates');
const { monthlyReport, customerMonth, customerHistory } = require('../services/billingService');
const { round2 } = require('../utils/haversine');
const { getPaging, pageMeta } = require('../utils/paginate');

const monthly = asyncHandler(async (req, res) => {
  const { year, month } = parseMonthQuery(req.query);
  const report = await monthlyReport(req.vendorId, year, month, req.query.q);
  const { page, limit, skip } = getPaging(req.query, 50);
  const rows = report.rows.slice(skip, skip + limit);
  sendSuccess(res, { year, month, rows, totals: report.totals }, 'OK', pageMeta(page, limit, report.rows.length));
});

const customerBill = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ _id: req.params.customerId, vendorId: req.vendorId });
  if (!customer) throw new AppError('Customer not found', 404);

  if (req.query.year && req.query.month) {
    const { year, month } = parseMonthQuery(req.query);
    const detail = await customerMonth(req.vendorId, customer._id, year, month);
    return sendSuccess(res, { customer, ...detail });
  }

  const history = await customerHistory(req.vendorId, customer._id);
  sendSuccess(res, { customer, ...history });
});

const summary = asyncHandler(async (req, res) => {
  const { year, month } = parseMonthQuery(req.query);
  const report = await monthlyReport(req.vendorId, year, month);
  sendSuccess(res, {
    year,
    month,
    totalSales: report.totals.totalBill,
    totalOutstanding: report.totals.totalPayable,
    totalQuantity: report.totals.totalQty,
    extraAmount: report.totals.extraAmount,
    paymentAmount: report.totals.paymentAmount,
    customers: report.totals.customers,
  });
});

const adjust = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ _id: req.params.customerId, vendorId: req.vendorId });
  if (!customer) throw new AppError('Customer not found', 404);
  const invoice = await Invoice.findOneAndUpdate(
    {
      vendorId: req.vendorId,
      customerId: customer._id,
      year: Number(req.body.year),
      month: Number(req.body.month),
    },
    {
      vendorId: req.vendorId,
      customerId: customer._id,
      year: Number(req.body.year),
      month: Number(req.body.month),
      adjustmentAmount: round2(req.body.adjustmentAmount),
      adjustmentReason: req.body.adjustmentReason,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  sendSuccess(res, invoice, 'Bill adjustment saved');
});

module.exports = { monthly, customerBill, summary, adjust };
