const MilkType = require('../models/MilkType');
const MilkRate = require('../models/MilkRate');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { round2 } = require('../utils/haversine');

const list = asyncHandler(async (req, res) => {
  const types = await MilkType.find({ vendorId: req.vendorId }).sort({ name: 1 });
  sendSuccess(res, types);
});

const create = asyncHandler(async (req, res) => {
  const name = req.body.name.trim();
  const existing = await MilkType.findOne({ vendorId: req.vendorId, name }).collation({
    locale: 'en',
    strength: 2,
  });
  if (existing) throw new AppError('This milk type already exists', 409);

  const ratePerLitre = round2(req.body.ratePerLitre);
  const milkType = await MilkType.create({
    vendorId: req.vendorId,
    name,
    ratePerLitre,
    isActive: true,
  });
  await MilkRate.create({
    vendorId: req.vendorId,
    milkTypeId: milkType._id,
    milkTypeName: milkType.name,
    ratePerLitre,
  });
  res.status(201);
  sendSuccess(res, milkType, 'Milk type added');
});

const update = asyncHandler(async (req, res) => {
  const milkType = await MilkType.findOne({ _id: req.params.id, vendorId: req.vendorId });
  if (!milkType) throw new AppError('Milk type not found', 404);

  if (req.body.name && req.body.name.trim() !== milkType.name) {
    const existing = await MilkType.findOne({
      vendorId: req.vendorId,
      name: req.body.name.trim(),
      _id: { $ne: milkType._id },
    }).collation({ locale: 'en', strength: 2 });
    if (existing) throw new AppError('This milk type already exists', 409);
    milkType.name = req.body.name.trim();
  }

  let rateChanged = false;
  if (req.body.ratePerLitre !== undefined) {
    const nextRate = round2(req.body.ratePerLitre);
    if (nextRate !== milkType.ratePerLitre) {
      milkType.ratePerLitre = nextRate;
      rateChanged = true;
    }
  }
  if (req.body.isActive !== undefined) milkType.isActive = req.body.isActive;
  await milkType.save();

  if (rateChanged) {
    await MilkRate.create({
      vendorId: req.vendorId,
      milkTypeId: milkType._id,
      milkTypeName: milkType.name,
      ratePerLitre: milkType.ratePerLitre,
    });
  }

  sendSuccess(res, milkType, 'Milk rate updated');
});

const history = asyncHandler(async (req, res) => {
  const filter = { vendorId: req.vendorId };
  if (req.query.milkTypeId) filter.milkTypeId = req.query.milkTypeId;
  const rates = await MilkRate.find(filter).sort({ createdAt: -1 }).limit(200);
  sendSuccess(res, rates);
});

module.exports = { list, create, update, history };
