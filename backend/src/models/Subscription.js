const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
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
      index: true,
    },
    milkTypeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MilkType',
      required: true,
    },
    milkTypeName: { type: String, required: true, trim: true },
    morningQuantity: { type: Number, required: true, min: 0 },
    eveningQuantity: { type: Number, required: true, min: 0 },
    ratePerLitre: { type: Number, required: true, min: 0 },
    startDate: { type: String, required: true },
    endDate: { type: String, default: null },
    status: {
      type: String,
      enum: ['active', 'paused', 'cancelled'],
      default: 'active',
    },
  },
  { timestamps: true }
);

subscriptionSchema.index({ vendorId: 1, customerId: 1, status: 1 });

module.exports = mongoose.model('Subscription', subscriptionSchema);
