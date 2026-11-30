const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      required: true,
    },
    year: { type: Number, required: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    adjustmentAmount: { type: Number, default: 0 },
    adjustmentReason: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

invoiceSchema.index(
  { vendorId: 1, customerId: 1, year: 1, month: 1 },
  { unique: true }
);

module.exports = mongoose.model('Invoice', invoiceSchema);
