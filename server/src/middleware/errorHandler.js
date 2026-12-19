export function sendError(res, status, field, message) {
  return res.status(status).json({
    error: { field, message },
  });
}

export function errorHandler(err, _req, res, _next) {
  console.error(err);
  sendError(res, 500, 'form', 'Something went wrong.');
}
