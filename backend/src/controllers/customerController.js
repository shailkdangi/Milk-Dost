const Customer = require('../models/Customer');
const Subscription = require('../models/Subscription');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { escapeRegex, getPaging, pageMeta } = require('../utils/paginate');

function applyLocation(target, body) {
  const hasLat = body.latitude !== undefined && body.latitude !== null && body.latitude !== '';
  const hasLng = body.longitude !== undefined && body.longitude !== null && body.longitude !== '';
  if (hasLat !== hasLng) {
    throw new AppError('Latitude and longitude are both required');
  }
  if (hasLat && hasLng) {
    target.location = {
      type: 'Point',
      coordinates: [Number(body.longitude), Number(body.latitude)],
    };
  }
}

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaging(req.query);
  const filter = { vendorId: req.vendorId };
  if (req.query.status === 'active') filter.isActive = true;
  if (req.query.status === 'inactive') filter.isActive = false;
  if (req.query.area) filter.area = new RegExp(`^${escapeRegex(req.query.area)}$`, 'i');
  if (req.query.q) {
    const pattern = new RegExp(escapeRegex(req.query.q), 'i');
    filter.$or = [{ name: pattern }, { mobile: pattern }];
  }

  const [customers, total, areas] = await Promise.all([
    Customer.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
    Customer.countDocuments(filter),
    Customer.distinct('area', { vendorId: req.vendorId, isActive: true }),
  ]);

  sendSuccess(res, customers, 'OK', { ...pageMeta(page, limit, total), areas: areas.sort() });
});

const create = asyncHandler(async (req, res) => {
  const customer = new Customer({
    vendorId: req.vendorId,
    name: req.body.name,
    mobile: req.body.mobile,
    address: req.body.address,
    area: req.body.area,
    city: req.body.city,
    notes: req.body.notes || '',
    isActive: req.body.isActive !== undefined ? req.body.isActive : true,
  });
  applyLocation(customer, req.body);
  await customer.save();
  res.status(201);
  sendSuccess(res, customer, 'Customer added');
});

const getOne = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ _id: req.params.id, vendorId: req.vendorId });
  if (!customer) throw new AppError('Customer not found', 404);
  const subscriptions = await Subscription.find({
    vendorId: req.vendorId,
    customerId: customer._id,
  }).sort({ createdAt: -1 });
  sendSuccess(res, { customer, subscriptions });
});

const update = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ _id: req.params.id, vendorId: req.vendorId });
  if (!customer) throw new AppError('Customer not found', 404);
  ['name', 'mobile', 'address', 'area', 'city', 'notes', 'isActive'].forEach((field) => {
    if (req.body[field] !== undefined) customer[field] = req.body[field];
  });
  applyLocation(customer, req.body);
  await customer.save();
  sendSuccess(res, customer, 'Customer updated');
});

const remove = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ _id: req.params.id, vendorId: req.vendorId });
  if (!customer) throw new AppError('Customer not found', 404);
  customer.isActive = false;
  await customer.save();
  sendSuccess(res, customer, 'Customer deactivated');
});

module.exports = { list, create, getOne, update, remove };
