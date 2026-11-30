const mongoose = require('mongoose');
const Customer = require('../models/Customer');
const Delivery = require('../models/Delivery');
const Invoice = require('../models/Invoice');
const ExtraEntry = require('../models/ExtraEntry');
const Payment = require('../models/Payment');
const { monthBounds, compareYearMonth } = require('../utils/dates');
const { round2 } = require('../utils/haversine');

function blankRow(customer) {
  return {
    customerId: customer._id,
    customerName: customer.name,
    mobile: customer.mobile || '',
    area: customer.area || '',
    isActive: customer.isActive !== false,
    totalQty: 0,
    milkAmount: 0,
    extraAmount: 0,
    paymentAmount: 0,
    totalBill: 0,
  };
}

function aggregateMap(rows) {
  return new Map(rows.map((row) => [String(row._id), row.amount]));
}

async function buildMonth(vendorId, year, month) {
  const { start, end } = monthBounds(year, month);
  const vendorObjectId = new mongoose.Types.ObjectId(vendorId);
  const [deliveries, priorDeliveries, adjustments, customers, extras, payments, priorExtras, priorPayments] = await Promise.all([
    Delivery.find({ vendorId: vendorObjectId, status: 'completed', date: { $gte: start, $lte: end } }).lean(),
    Delivery.aggregate([
      { $match: { vendorId: vendorObjectId, status: 'completed', date: { $lt: start } } },
      { $group: { _id: '$customerId', amount: { $sum: '$totalAmount' } } },
    ]),
    Invoice.find({ vendorId: vendorObjectId }).lean(),
    Customer.find({ vendorId: vendorObjectId }).sort({ name: 1 }).lean(),
    ExtraEntry.find({ vendorId: vendorObjectId, date: { $gte: start, $lte: end } }).lean(),
    Payment.find({ vendorId: vendorObjectId, date: { $gte: start, $lte: end } }).lean(),
    ExtraEntry.aggregate([
      { $match: { vendorId: vendorObjectId, date: { $lt: start } } },
      { $group: { _id: '$customerId', amount: { $sum: '$amount' } } },
    ]),
    Payment.aggregate([
      { $match: { vendorId: vendorObjectId, date: { $lt: start } } },
      { $group: { _id: '$customerId', amount: { $sum: '$amount' } } },
    ]),
  ]);
  const priorDeliveryMap = aggregateMap(priorDeliveries);
  const priorExtraMap = aggregateMap(priorExtras);
  const priorPaymentMap = aggregateMap(priorPayments);
  const monthAdjustments = new Map();
  const priorAdjustmentMap = new Map();
  adjustments.forEach((entry) => {
    const key = String(entry.customerId);
    if (compareYearMonth(entry.year, entry.month, year, month) < 0) {
      priorAdjustmentMap.set(key, (priorAdjustmentMap.get(key) || 0) + entry.adjustmentAmount);
    } else if (entry.year === year && entry.month === month) monthAdjustments.set(key, entry);
  });
  const rowsByCustomer = new Map(customers.map((customer) => [String(customer._id), blankRow(customer)]));
  const ensureRow = (customerId, name = 'Customer') => {
    const key = String(customerId);
    if (!rowsByCustomer.has(key)) rowsByCustomer.set(key, blankRow({ _id: customerId, name, isActive: false }));
    return rowsByCustomer.get(key);
  };
  deliveries.forEach((entry) => {
    const row = ensureRow(entry.customerId, entry.customerName);
    row.totalQty += entry.deliveredQuantity || 0;
    row.milkAmount += entry.totalAmount || 0;
  });
  extras.forEach((entry) => {
    const row = ensureRow(entry.customerId);
    row.extraAmount += entry.amount || 0;
  });
  payments.forEach((entry) => {
    const row = ensureRow(entry.customerId);
    row.paymentAmount += entry.amount || 0;
  });
  const rows = [...rowsByCustomer.values()].map((row) => {
    const key = String(row.customerId);
    const adjustment = monthAdjustments.get(key);
    const adjustmentAmount = adjustment?.adjustmentAmount || 0;
    const previousOutstanding = round2((priorDeliveryMap.get(key) || 0) + (priorExtraMap.get(key) || 0) + (priorAdjustmentMap.get(key) || 0) - (priorPaymentMap.get(key) || 0));
    const totalQty = round2(row.totalQty);
    const milkAmount = round2(row.milkAmount);
    const extraAmount = round2(row.extraAmount);
    const totalBill = round2(milkAmount + extraAmount);
    const paymentAmount = round2(row.paymentAmount);
    return {
      ...row,
      totalQty,
      milkAmount,
      extraAmount,
      totalBill,
      paymentAmount,
      previousOutstanding,
      adjustmentAmount: round2(adjustmentAmount),
      adjustmentReason: adjustment?.adjustmentReason || '',
      totalPayable: round2(previousOutstanding + totalBill + adjustmentAmount - paymentAmount),
    };
  }).filter((row) => row.isActive || row.totalBill || row.paymentAmount || row.adjustmentAmount || row.previousOutstanding)
    .sort((a, b) => a.customerName.localeCompare(b.customerName));
  return { rows, start, end, year, month };
}

function sumRows(rows) {
  const totals = rows.reduce((acc, row) => {
    ['totalQty', 'milkAmount', 'extraAmount', 'totalBill', 'paymentAmount', 'previousOutstanding', 'totalPayable'].forEach((key) => { acc[key] += row[key]; });
    acc.customers += 1;
    return acc;
  }, { totalQty: 0, milkAmount: 0, extraAmount: 0, totalBill: 0, paymentAmount: 0, previousOutstanding: 0, totalPayable: 0, customers: 0 });
  Object.keys(totals).forEach((key) => { if (key !== 'customers') totals[key] = round2(totals[key]); });
  return totals;
}

function filterRows(rows, query) {
  if (!query) return rows;
  const value = String(query).trim().toLowerCase();
  return rows.filter((row) => row.customerName.toLowerCase().includes(value) || String(row.mobile || '').includes(value));
}

async function monthlyReport(vendorId, year, month, query) {
  const built = await buildMonth(vendorId, year, month);
  const rows = filterRows(built.rows, query);
  return { year, month, start: built.start, end: built.end, rows, totals: sumRows(rows) };
}

async function customerMonth(vendorId, customerId, year, month) {
  const report = await monthlyReport(vendorId, year, month);
  const summary = report.rows.find((row) => String(row.customerId) === String(customerId));
  const { start, end } = monthBounds(year, month);
  const [deliveries, extras, payments] = await Promise.all([
    Delivery.find({ vendorId, customerId, date: { $gte: start, $lte: end } }).sort({ date: 1, shift: 1 }).lean(),
    ExtraEntry.find({ vendorId, customerId, date: { $gte: start, $lte: end } }).sort({ date: 1, shift: 1 }).lean(),
    Payment.find({ vendorId, customerId, date: { $gte: start, $lte: end } }).sort({ date: 1 }).lean(),
  ]);
  return { year, month, summary: summary || null, deliveries, extras, payments };
}

async function customerHistory(vendorId, customerId) {
  const customer = await Customer.findOne({ _id: customerId, vendorId }).lean();
  if (!customer) return null;
  const [deliveries, extras, payments, adjustments] = await Promise.all([
    Delivery.find({ vendorId, customerId, status: 'completed' }).sort({ date: -1 }).lean(),
    ExtraEntry.find({ vendorId, customerId }).lean(),
    Payment.find({ vendorId, customerId }).lean(),
    Invoice.find({ vendorId, customerId }).lean(),
  ]);
  const months = new Map();
  const rowFor = (date) => {
    const [year, month] = date.split('-').map(Number);
    const key = `${year}-${month}`;
    if (!months.has(key)) months.set(key, { year, month, totalQty: 0, milkAmount: 0, extraAmount: 0, totalBill: 0, paymentAmount: 0, adjustmentAmount: 0, adjustmentReason: '' });
    return months.get(key);
  };
  deliveries.forEach((entry) => {
    const row = rowFor(entry.date);
    row.totalQty += entry.deliveredQuantity || 0;
    row.milkAmount += entry.totalAmount || 0;
    row.totalBill += entry.totalAmount || 0;
  });
  extras.forEach((entry) => {
    const row = rowFor(entry.date);
    row.extraAmount += entry.amount || 0;
    row.totalBill += entry.amount || 0;
  });
  payments.forEach((entry) => { rowFor(entry.date).paymentAmount += entry.amount || 0; });
  adjustments.forEach((entry) => {
    const row = months.get(`${entry.year}-${entry.month}`) || rowFor(`${entry.year}-${String(entry.month).padStart(2, '0')}-01`);
    row.adjustmentAmount = entry.adjustmentAmount;
    row.adjustmentReason = entry.adjustmentReason;
  });
  const history = [...months.values()].sort((a, b) => compareYearMonth(b.year, b.month, a.year, a.month));
  let running = 0;
  [...history].reverse().forEach((row) => {
    running = round2(running + row.totalBill + row.adjustmentAmount - row.paymentAmount);
    row.totalPayable = running;
    Object.keys(row).forEach((key) => { if (typeof row[key] === 'number' && key !== 'year' && key !== 'month') row[key] = round2(row[key]); });
  });
  return { outstanding: running, months: history };
}

module.exports = { monthlyReport, customerMonth, customerHistory, sumRows };
