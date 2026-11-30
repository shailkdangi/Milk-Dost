const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true, index: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
  date: { type: String, required: true },
  amount: { type: Number, required: true, min: 0.01 },
  method: { type: String, enum: ['cash', 'upi', 'bank', 'other'], default: 'cash' },
  note: { type: String, trim: true, maxlength: 200, default: '' },
}, { timestamps: true });

paymentSchema.index({ vendorId: 1, customerId: 1, date: -1 });
module.exports = mongoose.model('Payment', paymentSchema);
