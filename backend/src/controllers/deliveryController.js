const Delivery = require('../models/Delivery');
const Customer = require('../models/Customer');
const MilkType = require('../models/MilkType');
const VendorSettings = require('../models/VendorSettings');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { todayISO } = require('../utils/dates');
const { getPaging, pageMeta } = require('../utils/paginate');
const { haversineMeters, round2 } = require('../utils/haversine');

async function findDelivery(vendorId, id) {
  const delivery = await Delivery.findOne({ _id: id, vendorId });
  if (!delivery) throw new AppError('Delivery not found', 404);
  return delivery;
}

async function findByClientRequest(vendorId, clientRequestId) {
  if (!clientRequestId) return null;
  return Delivery.findOne({ vendorId, clientRequestId });
}

const create = asyncHandler(async (req, res) => {
  const customer = await Customer.findOne({ _id: req.body.customerId, vendorId: req.vendorId, isActive: true });
  if (!customer) throw new AppError('Active customer not found', 404);
  const milkType = await MilkType.findOne({ _id: req.body.milkTypeId, vendorId: req.vendorId });
  if (!milkType) throw new AppError('Milk type not found', 404);
  const filter = {
    vendorId: req.vendorId,
    customerId: customer._id,
    date: req.body.date,
    shift: req.body.shift,
    subscriptionId: { $exists: false },
  };
  let delivery = await Delivery.findOne(filter).sort({ createdAt: 1 });
  if (delivery) {
    delivery.customerName = customer.name;
    delivery.area = customer.area;
    delivery.address = customer.address;
    delivery.milkTypeId = milkType._id;
    delivery.milkTypeName = milkType.name;
    delivery.expectedQuantity = round2(req.body.quantity);
    delivery.ratePerLitre = round2(req.body.ratePerLitre ?? milkType.ratePerLitre);
    if (delivery.status === 'completed') {
      delivery.deliveredQuantity = delivery.expectedQuantity;
      delivery.totalAmount = round2(delivery.deliveredQuantity * delivery.ratePerLitre);
    }
    if (req.body.remarks !== undefined) delivery.remarks = req.body.remarks;
    await delivery.save();
  } else {
    delivery = await Delivery.create({
    vendorId: req.vendorId,
    customerId: customer._id,
    customerName: customer.name,
    area: customer.area,
    address: customer.address,
    milkTypeId: milkType._id,
    milkTypeName: milkType.name,
    date: req.body.date,
    shift: req.body.shift,
    expectedQuantity: round2(req.body.quantity),
    deliveredQuantity: 0,
    ratePerLitre: round2(req.body.ratePerLitre ?? milkType.ratePerLitre),
    totalAmount: 0,
    status: 'pending',
    remarks: req.body.remarks || '',
    ...(Array.isArray(customer.location?.coordinates) ? { customerLocation: customer.location } : {}),
    });
  }
  res.status(201);
  sendSuccess(res, delivery, 'Delivery entry added');
});

const list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPaging(req.query, 100);
  const filter = { vendorId: req.vendorId };
  if (req.query.date) filter.date = req.query.date;
  if (req.query.shift) filter.shift = req.query.shift;
  if (req.query.customerId) filter.customerId = req.query.customerId;
  if (req.query.status) filter.status = req.query.status;

  const [deliveries, total] = await Promise.all([
    Delivery.find(filter).sort({ area: 1, customerName: 1 }).skip(skip).limit(limit),
    Delivery.countDocuments(filter),
  ]);
  sendSuccess(res, deliveries, 'OK', pageMeta(page, limit, total));
});

const today = asyncHandler(async (req, res) => {
  const date = req.query.date || todayISO();
  const filter = { vendorId: req.vendorId, date };
  if (req.query.shift) filter.shift = req.query.shift;
  const deliveries = await Delivery.find(filter).sort({ area: 1, customerName: 1 });
  sendSuccess(res, deliveries);
});

const complete = asyncHandler(async (req, res) => {
  const replay = await findByClientRequest(req.vendorId, req.body.clientRequestId);
  if (replay) return sendSuccess(res, replay, 'Delivery already saved');

  const delivery = await findDelivery(req.vendorId, req.params.id);
  if (delivery.status !== 'pending') {
    throw new AppError(`Delivery is already ${delivery.status}`, 409);
  }

  const settings = await VendorSettings.findOne({ vendorId: req.vendorId });
  const radius = settings?.gpsRadiusMeters || 100;
  const customer = await Customer.findOne({ _id: delivery.customerId, vendorId: req.vendorId });
  const latitude = req.body.latitude === undefined || req.body.latitude === null ? null : Number(req.body.latitude);
  const longitude = req.body.longitude === undefined || req.body.longitude === null ? null : Number(req.body.longitude);
  const customerCoordinates = customer?.location?.coordinates;

  let gpsStatus = 'UNAVAILABLE';
  if (latitude !== null && longitude !== null) {
    delivery.vendorLocation = { type: 'Point', coordinates: [longitude, latitude] };
    delivery.gpsAccuracy = req.body.accuracy === undefined ? null : Number(req.body.accuracy);
  }
  if (
    latitude !== null &&
    longitude !== null &&
    Array.isArray(customerCoordinates) &&
    customerCoordinates.length === 2
  ) {
    const distance = haversineMeters(latitude, longitude, customerCoordinates[1], customerCoordinates[0]);
    delivery.customerLocation = { type: 'Point', coordinates: customerCoordinates };
    delivery.gpsDistanceMeters = Math.round(distance);
    gpsStatus = distance <= radius ? 'VERIFIED' : 'OUTSIDE_RADIUS';
  }

  const deliveredQuantity = round2(req.body.deliveredQuantity);
  delivery.deliveredQuantity = deliveredQuantity;
  delivery.totalAmount = round2(deliveredQuantity * delivery.ratePerLitre);
  delivery.status = 'completed';
  delivery.remarks = req.body.remarks || '';
  delivery.gpsStatus = gpsStatus;
  delivery.deliveredAt = new Date();
  if (req.body.clientRequestId) delivery.clientRequestId = req.body.clientRequestId;
  await delivery.save();
  sendSuccess(res, delivery, 'Delivery confirmed');
});

const skip = asyncHandler(async (req, res) => {
  const replay = await findByClientRequest(req.vendorId, req.body.clientRequestId);
  if (replay) return sendSuccess(res, replay, 'Delivery already saved');

  const delivery = await findDelivery(req.vendorId, req.params.id);
  if (delivery.status !== 'pending') {
    throw new AppError(`Delivery is already ${delivery.status}`, 409);
  }
  delivery.status = 'skipped';
  delivery.deliveredQuantity = 0;
  delivery.totalAmount = 0;
  delivery.remarks = req.body.remarks || '';
  delivery.gpsStatus = 'UNAVAILABLE';
  delivery.deliveredAt = new Date();
  if (req.body.clientRequestId) delivery.clientRequestId = req.body.clientRequestId;
  await delivery.save();
  sendSuccess(res, delivery, 'Delivery skipped');
});

module.exports = { create, list, today, complete, skip };
