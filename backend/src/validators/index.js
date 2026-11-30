const { body, param, query } = require('express-validator');

const mobile = (field = 'mobile') =>
  body(field)
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage('Enter a valid 10-digit mobile number');

const isoDate = (field) =>
  body(field)
    .trim()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage(`${field} must be YYYY-MM-DD`);

const objectIdParam = (name = 'id') =>
  param(name).isMongoId().withMessage('Invalid id');

const authValidators = {
  register: [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name is required'),
    body('businessName').trim().isLength({ min: 2, max: 80 }).withMessage('Business name is required'),
    mobile(),
    body('password').isLength({ min: 6, max: 64 }).withMessage('Password must be at least 6 characters'),
    body('address').trim().isLength({ min: 3, max: 200 }).withMessage('Address is required'),
    body('city').trim().isLength({ min: 2, max: 60 }).withMessage('City is required'),
  ],
  login: [
    mobile(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  refresh: [body('refreshToken').notEmpty().withMessage('Refresh token is required')],
  profile: [
    body('name').optional().trim().isLength({ min: 2, max: 80 }),
    body('businessName').optional().trim().isLength({ min: 2, max: 80 }),
    body('mobile').optional().trim().matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit mobile number'),
    body('address').optional().trim().isLength({ min: 3, max: 200 }),
    body('city').optional().trim().isLength({ min: 2, max: 60 }),
    body('newPassword').optional().isLength({ min: 6, max: 64 }),
    body('currentPassword').optional().isString(),
  ],
};

const customerValidators = {
  create: [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Customer name is required'),
    mobile(),
    body('address').trim().isLength({ min: 3, max: 200 }).withMessage('Address is required'),
    body('area').trim().isLength({ min: 2, max: 80 }).withMessage('Area is required'),
    body('city').trim().isLength({ min: 2, max: 60 }).withMessage('City is required'),
    body('notes').optional().isLength({ max: 300 }),
    body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
    body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
    body('isActive').optional().isBoolean(),
  ],
  update: [
    objectIdParam(),
    body('name').optional().trim().isLength({ min: 2, max: 80 }),
    body('mobile').optional().trim().matches(/^[6-9]\d{9}$/).withMessage('Enter a valid 10-digit mobile number'),
    body('address').optional().trim().isLength({ min: 3, max: 200 }),
    body('area').optional().trim().isLength({ min: 2, max: 80 }),
    body('city').optional().trim().isLength({ min: 2, max: 60 }),
    body('notes').optional().isLength({ max: 300 }),
    body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
    body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
    body('isActive').optional().isBoolean(),
  ],
  id: [objectIdParam()],
  list: [
    query('q').optional().isString(),
    query('area').optional().isString(),
    query('status').optional().isIn(['active', 'inactive', 'all']),
  ],
};

const milkRateValidators = {
  create: [
    body('name').trim().isLength({ min: 2, max: 40 }).withMessage('Milk type name is required'),
    body('ratePerLitre').isFloat({ min: 0, max: 10000 }).withMessage('Rate per litre is required'),
  ],
  update: [
    objectIdParam(),
    body('name').optional().trim().isLength({ min: 2, max: 40 }),
    body('ratePerLitre').optional().isFloat({ min: 0, max: 10000 }),
    body('isActive').optional().isBoolean(),
  ],
};

const quantity = (field) =>
  body(field).isFloat({ min: 0, max: 50 }).withMessage(`${field} must be between 0 and 50`);

const subscriptionValidators = {
  create: [
    body('customerId').isMongoId().withMessage('Customer is required'),
    body('milkTypeId').isMongoId().withMessage('Milk type is required'),
    quantity('morningQuantity'),
    quantity('eveningQuantity'),
    body('ratePerLitre').optional().isFloat({ min: 0, max: 10000 }),
    isoDate('startDate'),
    body('endDate').optional({ nullable: true }).custom((value) => {
      if (value === null || value === '') return true;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('endDate must be YYYY-MM-DD');
      return true;
    }),
  ],
  update: [
    objectIdParam(),
    body('milkTypeId').optional().isMongoId(),
    body('morningQuantity').optional().isFloat({ min: 0, max: 50 }),
    body('eveningQuantity').optional().isFloat({ min: 0, max: 50 }),
    body('ratePerLitre').optional().isFloat({ min: 0, max: 10000 }),
    body('startDate').optional().matches(/^\d{4}-\d{2}-\d{2}$/),
    body('endDate').optional({ nullable: true }).custom((value) => {
      if (value === null || value === '') return true;
      if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error('endDate must be YYYY-MM-DD');
      return true;
    }),
  ],
  id: [objectIdParam()],
};

const deliveryValidators = {
  create: [
    body('customerId').isMongoId().withMessage('Customer is required'),
    body('milkTypeId').isMongoId().withMessage('Milk type is required'),
    isoDate('date'),
    body('shift').isIn(['morning', 'evening']),
    quantity('quantity').custom((value) => Number(value) > 0 || Promise.reject(new Error('Quantity must be greater than zero'))),
    body('ratePerLitre').optional().isFloat({ min: 0, max: 10000 }),
    body('remarks').optional().isLength({ max: 300 }),
  ],
  generate: [
    body('date').trim().matches(/^\d{4}-\d{2}-\d{2}$/).withMessage('Date must be YYYY-MM-DD'),
    body('shift').optional().isIn(['morning', 'evening']),
  ],
  list: [
    query('date').optional().matches(/^\d{4}-\d{2}-\d{2}$/),
    query('shift').optional().isIn(['morning', 'evening']),
    query('customerId').optional().isMongoId(),
    query('status').optional().isIn(['pending', 'completed', 'skipped']),
  ],
  complete: [
    objectIdParam(),
    body('deliveredQuantity').isFloat({ min: 0, max: 50 }).withMessage('Delivered quantity is required'),
    body('remarks').optional().isLength({ max: 300 }),
    body('latitude').optional({ nullable: true }).isFloat({ min: -90, max: 90 }),
    body('longitude').optional({ nullable: true }).isFloat({ min: -180, max: 180 }),
    body('accuracy').optional({ nullable: true }).isFloat({ min: 0 }),
    body('clientRequestId').optional().isString().isLength({ max: 80 }),
  ],
  skip: [
    objectIdParam(),
    body('remarks').optional().isLength({ max: 300 }),
    body('clientRequestId').optional().isString().isLength({ max: 80 }),
  ],
};

const ledgerValidators = {
  extra: [
    body('customerId').isMongoId().withMessage('Customer is required'),
    isoDate('date'),
    body('shift').isIn(['morning', 'evening']),
    body('title').trim().isLength({ min: 1, max: 40 }).withMessage('Enter an item name'),
    body('amount').isFloat({ min: 0, max: 1000000 }).withMessage('Enter a valid amount'),
  ],
  payment: [
    body('customerId').isMongoId().withMessage('Customer is required'),
    isoDate('date'),
    body('amount').isFloat({ min: 0.01, max: 1000000 }).withMessage('Enter a valid payment amount'),
    body('method').optional().isIn(['cash', 'upi', 'bank', 'other']),
    body('note').optional().isLength({ max: 200 }),
  ],
};

const billingValidators = {
  month: [
    query('year').optional().isInt({ min: 2000, max: 2100 }),
    query('month').optional().isInt({ min: 1, max: 12 }),
    query('q').optional().isString(),
  ],
  adjustment: [
    objectIdParam('customerId'),
    body('year').isInt({ min: 2000, max: 2100 }),
    body('month').isInt({ min: 1, max: 12 }),
    body('adjustmentAmount').isFloat({ min: -1000000, max: 1000000 }),
    body('adjustmentReason').trim().isLength({ min: 3, max: 200 }).withMessage('Adjustment reason is required'),
  ],
};

const settingsValidators = {
  update: [
    body('gpsRadiusMeters').isInt({ min: 20, max: 1000 }).withMessage('Radius must be between 20 and 1000 metres'),
  ],
};

module.exports = {
  authValidators,
  customerValidators,
  milkRateValidators,
  subscriptionValidators,
  deliveryValidators,
  ledgerValidators,
  billingValidators,
  settingsValidators,
};
