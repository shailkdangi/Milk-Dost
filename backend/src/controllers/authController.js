const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Vendor = require('../models/Vendor');
const VendorSettings = require('../models/VendorSettings');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { getEnv } = require('../config/env');

function publicVendor(vendor) {
  return {
    id: vendor._id,
    name: vendor.name,
    businessName: vendor.businessName,
    mobile: vendor.mobile,
    address: vendor.address,
    city: vendor.city,
    isActive: vendor.isActive,
    subscriptionPlan: vendor.subscriptionPlan,
    subscriptionExpiresAt: vendor.subscriptionExpiresAt,
  };
}

function signTokens(vendor) {
  const { jwtAccessSecret, jwtRefreshSecret, jwtExpiresIn } = getEnv();
  if (!jwtAccessSecret || !jwtRefreshSecret) {
    throw new AppError('Server auth is not configured', 500);
  }
  const accessToken = jwt.sign({ vendorId: vendor._id.toString() }, jwtAccessSecret, {
    expiresIn: jwtExpiresIn,
  });
  const refreshToken = jwt.sign(
    { vendorId: vendor._id.toString(), type: 'refresh' },
    jwtRefreshSecret,
    { expiresIn: '30d' }
  );
  return { accessToken, refreshToken };
}

const register = asyncHandler(async (req, res) => {
  const { name, businessName, mobile, password, address, city } = req.body;
  const existing = await Vendor.findOne({ mobile });
  if (existing) throw new AppError('This mobile number is already registered', 409);

  const vendor = await Vendor.create({
    name,
    businessName,
    mobile,
    password: await bcrypt.hash(password, 10),
    address,
    city,
  });
  await VendorSettings.create({ vendorId: vendor._id, gpsRadiusMeters: 100 });

  res.status(201);
  sendSuccess(res, { vendor: publicVendor(vendor), ...signTokens(vendor) }, 'Registration successful');
});

const login = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findOne({ mobile: req.body.mobile }).select('+password');
  if (!vendor || !vendor.isActive) throw new AppError('Mobile number or password is incorrect', 401);
  const match = await bcrypt.compare(req.body.password, vendor.password);
  if (!match) throw new AppError('Mobile number or password is incorrect', 401);
  sendSuccess(res, { vendor: publicVendor(vendor), ...signTokens(vendor) }, 'Login successful');
});

const refresh = asyncHandler(async (req, res) => {
  const { jwtRefreshSecret } = getEnv();
  if (!jwtRefreshSecret) throw new AppError('Server auth is not configured', 500);
  let decoded;
  try {
    decoded = jwt.verify(req.body.refreshToken, jwtRefreshSecret);
  } catch (error) {
    throw new AppError('Session expired. Please login again.', 401);
  }
  if (decoded.type !== 'refresh') throw new AppError('Invalid refresh token', 401);
  const vendor = await Vendor.findById(decoded.vendorId);
  if (!vendor || !vendor.isActive) throw new AppError('Vendor account not found', 401);
  sendSuccess(res, { vendor: publicVendor(vendor), ...signTokens(vendor) }, 'Session refreshed');
});

const me = asyncHandler(async (req, res) => {
  sendSuccess(res, publicVendor(req.vendor));
});

const updateProfile = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.vendorId).select('+password');
  const fields = ['name', 'businessName', 'address', 'city'];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) vendor[field] = req.body[field];
  });

  if (req.body.mobile && req.body.mobile !== vendor.mobile) {
    const taken = await Vendor.findOne({ mobile: req.body.mobile, _id: { $ne: vendor._id } });
    if (taken) throw new AppError('This mobile number is already registered', 409);
    vendor.mobile = req.body.mobile;
  }

  if (req.body.newPassword) {
    if (!req.body.currentPassword) throw new AppError('Current password is required');
    const match = await bcrypt.compare(req.body.currentPassword, vendor.password);
    if (!match) throw new AppError('Current password is incorrect', 401);
    vendor.password = await bcrypt.hash(req.body.newPassword, 10);
  }

  await vendor.save();
  sendSuccess(res, publicVendor(vendor), 'Profile updated');
});

module.exports = { register, login, refresh, me, updateProfile };
