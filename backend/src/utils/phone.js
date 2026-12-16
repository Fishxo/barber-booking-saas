// Ethiopian mobile numbers: 10 digits starting with 09 or 07.
const PHONE_PATTERN = /^0[79]\d{8}$/;
const PHONE_MESSAGE = 'Phone number must be 10 digits and start with 09 or 07';

module.exports = { PHONE_PATTERN, PHONE_MESSAGE };
