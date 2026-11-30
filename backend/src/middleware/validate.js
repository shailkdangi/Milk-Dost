const { validationResult } = require('express-validator');
const { sendError } = require('../utils/apiResponse');

function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  return sendError(
    res,
    400,
    'Validation failed',
    result.array().map((item) => ({ field: item.path, message: item.msg }))
  );
}

module.exports = validate;
