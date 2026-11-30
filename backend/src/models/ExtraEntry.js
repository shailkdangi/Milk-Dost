const mongoose = require('mongoose');

const extraEntrySchema = new mongoose.Schema({
  vendorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', required: true, index: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
  date: { type: String, required: true },
  shift: { type: String, enum: ['morning', 'evening'], required: true },
  title: { type: String, required: true, trim: true, maxlength: 40 },
  amount: { type: Number, required: true, min: 0 },
}, { timestamps: true });

extraEntrySchema.index({ vendorId: 1, customerId: 1, date: 1 });
module.exports = mongoose.model('ExtraEntry', extraEntrySchema);
