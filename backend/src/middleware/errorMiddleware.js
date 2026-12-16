function notFound(request, response, next) {
  const error = new Error(`Route not found: ${request.method} ${request.originalUrl}`);
  error.statusCode = 404;
  next(error);
}

function errorHandler(error, request, response, next) {
  if (error.code === '23P01') {
    return response.status(409).json({ message: 'The selected appointment time is no longer available' });
  }
  // A badly formed id or date is the caller's mistake.
  if (['22P02', '22007', '22008'].includes(error.code)) {
    return response.status(400).json({ message: 'Invalid request' });
  }

  const statusCode = error.statusCode || 500;
  // Only the stack: some errors carry the database address and password in their other fields.
  if (statusCode >= 500) console.error(error.stack);

  return response.status(statusCode).json({
    message: statusCode === 500 ? 'Internal server error' : error.message,
  });
}

module.exports = { notFound, errorHandler };
