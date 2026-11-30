const mongoose = require('mongoose');

const milkRateSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    milkTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MilkType',
      required: true,
    },
    milkTypeName: { type: String, required: true, trim: true },
    ratePerLitre: { type: Number, required: true, min: 0 },
    effectiveFrom: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

milkRateSchema.index({ vendorId: 1, milkTypeId: 1, createdAt: -1 });

module.exports = mongoose.model('MilkRate', milkRateSchema);
