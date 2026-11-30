const Vendor = require('../models/Vendor');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const listVendors = asyncHandler(async (req, res) => {
  const vendors = await Vendor.find().select('-password').sort({ createdAt: -1 }).lean();
  sendSuccess(res, vendors);
});

const updateVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.findById(req.params.id);
  if (!vendor) throw new AppError('Vendor not found', 404);
  if (req.body.isActive !== undefined) vendor.isActive = req.body.isActive;
  if (req.body.subscriptionPlan !== undefined) vendor.subscriptionPlan = req.body.subscriptionPlan;
  if (req.body.subscriptionExpiresAt !== undefined) {
    const expiry = req.body.subscriptionExpiresAt;
    const date = expiry === null || expiry === '' ? null : new Date(expiry);
    if (date && Number.isNaN(date.getTime())) throw new AppError('Subscription expiry is invalid');
    vendor.subscriptionExpiresAt = date;
    if (date && date <= new Date()) vendor.isActive = false;
  }
  await vendor.save();
  const result = vendor.toObject();
  delete result.password;
  sendSuccess(res, result, 'Vendor updated');
});

module.exports = { listVendors, updateVendor };
