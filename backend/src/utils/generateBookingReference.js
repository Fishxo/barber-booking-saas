const crypto = require('node:crypto');

function generateBookingReference() {
  return `BS-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
}

module.exports = { generateBookingReference };
