const mongoose = require('mongoose');

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'] },
    coordinates: { type: [Number] },
  },
  { _id: false }
);

const deliverySchema = new mongoose.Schema(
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
    customerName: { type: String, required: true },
    area: { type: String, default: '' },
    address: { type: String, default: '' },
    subscriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Subscription',
      required: false,
    },
    milkTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MilkType',
      required: true,
    },
    milkTypeName: { type: String, required: true },
    date: { type: String, required: true },
    shift: { type: String, enum: ['morning', 'evening'], required: true },
    expectedQuantity: { type: Number, required: true, min: 0 },
    deliveredQuantity: { type: Number, default: 0, min: 0 },
    ratePerLitre: { type: Number, required: true, min: 0 },
    totalAmount: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ['pending', 'completed', 'skipped'],
      default: 'pending',
    },
    remarks: { type: String, default: '' },
    vendorLocation: { type: pointSchema, default: undefined },
    customerLocation: { type: pointSchema, default: undefined },
    gpsDistanceMeters: { type: Number, default: null },
    gpsStatus: {
      type: String,
      enum: ['VERIFIED', 'OUTSIDE_RADIUS', 'UNAVAILABLE'],
    },
    gpsAccuracy: { type: Number, default: null },
    deliveredAt: { type: Date, default: null },
    clientRequestId: { type: String, default: undefined },
  },
  { timestamps: true }
);

deliverySchema.index({ vendorId: 1, subscriptionId: 1, date: 1, shift: 1 });
deliverySchema.index({ vendorId: 1, date: 1, shift: 1, status: 1 });
deliverySchema.index({ vendorId: 1, customerId: 1, date: -1 });
deliverySchema.index(
  { vendorId: 1, clientRequestId: 1 },
  {
    unique: true,
    partialFilterExpression: { clientRequestId: { $type: 'string' } },
  }
);

module.exports = mongoose.model('Delivery', deliverySchema);
