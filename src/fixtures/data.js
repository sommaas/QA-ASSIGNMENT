// Test data builders. Everything a test creates carries a unique marker (time plus random).
const crypto = require('crypto');

const marker = () => `${Date.now()}${crypto.randomBytes(3).toString('hex')}`;

// A password that meets FR-AUTH-03 and is made new for every user. It is never printed.
const password = () => `Qa9!${crypto.randomBytes(6).toString('hex')}Zx`;

function yearsAgo(years) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return d.toISOString().slice(0, 10);
}

function user(overrides = {}) {
  const m = marker();
  return { first_name: 'Qa', last_name: `Tester${m.slice(-6)}`, email: `qa${m}@example.com`, password: password(), dob: yearsAgo(30), ...overrides };
}

// Billing address whose city and state come from GET /postcode-lookup (SRS D33).
const lookup = { country: 'BD', postcode: '1207', house_number: '1' };

module.exports = { marker, password, user, yearsAgo, lookup };
