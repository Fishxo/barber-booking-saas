const fail = require('../utils/fail');

// Kept in memory, which is enough for one server. Slows password guessing and spam bookings.
module.exports = function rateLimit(limit, minutes) {
  const hits = new Map();
  return (request, response, next) => {
    const now = Date.now();
    if (hits.size > 10000) hits.clear();
    const entry = hits.get(request.ip);
    if (!entry || entry.until < now) {
      hits.set(request.ip, { count: 1, until: now + minutes * 60000 });
      return next();
    }
    entry.count += 1;
    return entry.count > limit ? next(fail(429, 'Too many attempts. Try again in a few minutes.')) : next();
  };
};
