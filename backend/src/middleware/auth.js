const jwt = require('jsonwebtoken');
const Vendor = require('../models/Vendor');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getEnv } = require('../config/env');

const protect = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) {
    throw new AppError('Login required', 401);
  }

  const { jwtAccessSecret } = getEnv();
  if (!jwtAccessSecret) {
    throw new AppError('Server auth is not configured', 500);
  }

  let decoded;
  try {
    decoded = jwt.verify(token, jwtAccessSecret);
  } catch (error) {
    throw new AppError('Session expired. Please login again.', 401);
  }

  const vendor = await Vendor.findById(decoded.vendorId);
  if (!vendor || !vendor.isActive || (vendor.subscriptionExpiresAt && vendor.subscriptionExpiresAt <= new Date())) {
    throw new AppError('Vendor account not found', 401);
  }

  req.vendor = vendor;
  req.vendorId = vendor._id;
  if (vendor.subscriptionExpiresAt && vendor.subscriptionExpiresAt <= new Date()) {
    vendor.isActive = false;
    await vendor.save();
    throw new AppError('Vendor subscription expired. Contact the administrator.', 403);
  }
  next();
});

const protectAdmin = asyncHandler(async (req, res, next) => {
  const { adminToken } = getEnv();
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!adminToken || !token || token !== adminToken) throw new AppError('Admin access denied', 401);
  next();
});

module.exports = { protect, protectAdmin };
