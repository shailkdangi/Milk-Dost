const mongoose = require('mongoose');

const customerSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    area: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    location: {
      type: { type: String, enum: ['Point'] },
      coordinates: { type: [Number] },
    },
    notes: { type: String, default: '', trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

customerSchema.index({ vendorId: 1, mobile: 1 });
customerSchema.index({ vendorId: 1, name: 1 });
customerSchema.index({ vendorId: 1, area: 1 });
customerSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Customer', customerSchema);
