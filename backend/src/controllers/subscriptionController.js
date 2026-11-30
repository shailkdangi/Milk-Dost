const Subscription = require('../models/Subscription');
const Customer = require('../models/Customer');
const MilkType = require('../models/MilkType');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { todayISO, isISODate } = require('../utils/dates');
const { round2 } = require('../utils/haversine');

async function loadOwned(vendorId, customerId, milkTypeId) {
  const customer = await Customer.findOne({ _id: customerId, vendorId });
  if (!customer) throw new AppError('Customer not found', 404);
  const milkType = await MilkType.findOne({ _id: milkTypeId, vendorId });
  if (!milkType || !milkType.isActive) throw new AppError('Milk type not found', 404);
  return { customer, milkType };
}

function assertQuantities(morning, evening) {
  if (Number(morning) <= 0 && Number(evening) <= 0) {
    throw new AppError('Enter a morning or evening quantity');
  }
}

const list = asyncHandler(async (req, res) => {
  const filter = { vendorId: req.vendorId };
  if (req.query.customerId) filter.customerId = req.query.customerId;
  if (req.query.status) filter.status = req.query.status;
  const subscriptions = await Subscription.find(filter).sort({ createdAt: -1 });
  sendSuccess(res, subscriptions);
});

const create = asyncHandler(async (req, res) => {
  assertQuantities(req.body.morningQuantity, req.body.eveningQuantity);
  if (req.body.endDate && req.body.endDate < req.body.startDate) {
    throw new AppError('End date cannot be before the start date');
  }
  const { milkType } = await loadOwned(req.vendorId, req.body.customerId, req.body.milkTypeId);
  const subscription = await Subscription.create({
    vendorId: req.vendorId,
    customerId: req.body.customerId,
    milkTypeId: milkType._id,
    milkTypeName: milkType.name,
    morningQuantity: round2(req.body.morningQuantity),
    eveningQuantity: round2(req.body.eveningQuantity),
    ratePerLitre:
      req.body.ratePerLitre !== undefined ? round2(req.body.ratePerLitre) : milkType.ratePerLitre,
    startDate: req.body.startDate,
    endDate: req.body.endDate || null,
    status: 'active',
  });
  res.status(201);
  sendSuccess(res, subscription, 'Subscription added');
});

const update = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOne({ _id: req.params.id, vendorId: req.vendorId });
  if (!subscription) throw new AppError('Subscription not found', 404);
  if (subscription.status === 'cancelled') throw new AppError('Cancelled subscriptions cannot be edited');

  if (req.body.milkTypeId) {
    const milkType = await MilkType.findOne({ _id: req.body.milkTypeId, vendorId: req.vendorId });
    if (!milkType) throw new AppError('Milk type not found', 404);
    subscription.milkTypeId = milkType._id;
    subscription.milkTypeName = milkType.name;
    if (req.body.ratePerLitre === undefined) subscription.ratePerLitre = milkType.ratePerLitre;
  }

  ['morningQuantity', 'eveningQuantity', 'ratePerLitre'].forEach((field) => {
    if (req.body[field] !== undefined) subscription[field] = round2(req.body[field]);
  });
  if (req.body.startDate) {
    if (!isISODate(req.body.startDate)) throw new AppError('Start date is invalid');
    subscription.startDate = req.body.startDate;
  }
  if (req.body.endDate !== undefined) subscription.endDate = req.body.endDate || null;
  if (subscription.endDate && subscription.endDate < subscription.startDate) {
    throw new AppError('End date cannot be before the start date');
  }
  assertQuantities(subscription.morningQuantity, subscription.eveningQuantity);
  await subscription.save();
  sendSuccess(res, subscription, 'Subscription updated');
});

const pause = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOne({ _id: req.params.id, vendorId: req.vendorId });
  if (!subscription) throw new AppError('Subscription not found', 404);
  if (subscription.status === 'cancelled') throw new AppError('Cancelled subscriptions cannot be paused');
  subscription.status = 'paused';
  await subscription.save();
  sendSuccess(res, subscription, 'Subscription paused');
});

const resume = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOne({ _id: req.params.id, vendorId: req.vendorId });
  if (!subscription) throw new AppError('Subscription not found', 404);
  if (subscription.status === 'cancelled') throw new AppError('Cancelled subscriptions cannot be resumed');
  subscription.status = 'active';
  await subscription.save();
  sendSuccess(res, subscription, 'Subscription resumed');
});

const cancel = asyncHandler(async (req, res) => {
  const subscription = await Subscription.findOne({ _id: req.params.id, vendorId: req.vendorId });
  if (!subscription) throw new AppError('Subscription not found', 404);
  subscription.status = 'cancelled';
  if (!subscription.endDate) subscription.endDate = todayISO();
  await subscription.save();
  sendSuccess(res, subscription, 'Subscription cancelled');
});

module.exports = { list, create, update, pause, resume, cancel };
