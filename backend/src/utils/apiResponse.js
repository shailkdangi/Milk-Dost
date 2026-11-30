function sendSuccess(res, data, message = 'OK', meta) {
  const body = { success: true, message, data };
  if (meta) body.meta = meta;
  return res.json(body);
}

function sendError(res, status, message, errors) {
  return res.status(status).json({
    success: false,
    message,
    errors: errors || null,
  });
}

module.exports = { sendSuccess, sendError };
