// An error whose message is safe to show to the person using the site.
module.exports = function fail(statusCode, message) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};
