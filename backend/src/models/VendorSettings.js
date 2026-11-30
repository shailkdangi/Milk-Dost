const mongoose = require('mongoose');

const vendorSettingsSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      unique: true,
    },
    gpsRadiusMeters: { type: Number, default: 100, min: 20, max: 1000 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('VendorSettings', vendorSettingsSchema);
