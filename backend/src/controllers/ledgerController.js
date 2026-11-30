const Customer = require('../models/Customer');
const ExtraEntry = require('../models/ExtraEntry');
const Payment = require('../models/Payment');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { round2 } = require('../utils/haversine');

async function ownedCustomer(vendorId, customerId) {
  const customer = await Customer.findOne({ _id: customerId, vendorId });
  if (!customer) throw new AppError('Customer not found', 404);
  return customer;
}

const createExtra = asyncHandler(async (req, res) => {
  await ownedCustomer(req.vendorId, req.body.customerId);
  const entry = await ExtraEntry.create({
    vendorId: req.vendorId,
    customerId: req.body.customerId,
    date: req.body.date,
    shift: req.body.shift,
    title: req.body.title.trim(),
    amount: round2(req.body.amount),
  });
  res.status(201);
  sendSuccess(res, entry, 'Extra charge added');
});

const createPayment = asyncHandler(async (req, res) => {
  await ownedCustomer(req.vendorId, req.body.customerId);
  const payment = await Payment.create({
    vendorId: req.vendorId,
    customerId: req.body.customerId,
    date: req.body.date,
    amount: round2(req.body.amount),
    method: req.body.method || 'cash',
    note: req.body.note || '',
  });
  res.status(201);
  sendSuccess(res, payment, 'Payment recorded');
});

module.exports = { createExtra, createPayment };
