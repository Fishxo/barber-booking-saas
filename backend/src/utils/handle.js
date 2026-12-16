// Sends anything a handler throws to the error middleware.
module.exports = (handler) => (request, response, next) => handler(request, response, next).catch(next);
