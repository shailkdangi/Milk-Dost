const VendorSettings = require('../models/VendorSettings');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const getSettings = asyncHandler(async (req, res) => {
  let settings = await VendorSettings.findOne({ vendorId: req.vendorId });
  if (!settings) {
    settings = await VendorSettings.create({ vendorId: req.vendorId, gpsRadiusMeters: 100 });
  }
  sendSuccess(res, settings);
});

const updateSettings = asyncHandler(async (req, res) => {
  const settings = await VendorSettings.findOneAndUpdate(
    { vendorId: req.vendorId },
    { vendorId: req.vendorId, gpsRadiusMeters: Number(req.body.gpsRadiusMeters) },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
  sendSuccess(res, settings, 'Settings saved');
});

module.exports = { getSettings, updateSettings };
