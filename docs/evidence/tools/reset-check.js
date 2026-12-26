// Reads the signs of a reset of the shared demo database. Read-only, except that it registers
// the project account again when that account is gone (ADR 0002, decision 1).
// Usage: node docs/evidence/tools/reset-check.js >> docs/evidence/reset-observed.txt
// No password or token is printed.
require('dotenv').config();
const API = process.env.API_URL;
async function call(method, path, { body, token } = {}) {
  const h = { Accept: 'application/json' };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  const res = await fetch(API + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  let json = null; try { json = JSON.parse(await res.text()); } catch { /* not JSON */ }
  return { status: res.status, json };
}
(async () => {
  const e = process.env;
  console.log(`--- reset check at ${new Date().toISOString()} (${API})`);
  const admin = await call('POST', '/users/login', { body: { email: e.ADMIN_EMAIL, password: e.ADMIN_PASSWORD } });
  if (admin.status !== 200) { console.log(`admin login -> ${admin.status}; stopped`); process.exitCode = 1; return; }
  const token = admin.json.access_token;
  console.log(`admin record created_at: ${(await call('GET', '/users/me', { token })).json.created_at} UTC (the time of the last reset)`);
  let mine = await call('POST', '/users/login', { body: { email: e.USER_EMAIL, password: e.USER_PASSWORD } });
  console.log(`project account login -> ${mine.status}`);
  if (mine.status === 401) {
    const reg = await call('POST', '/users/register', { body: { first_name: e.USER_FIRST_NAME, last_name: e.USER_LAST_NAME, email: e.USER_EMAIL, password: e.USER_PASSWORD, dob: '1995-05-15', phone: '0123456789', address: { street: 'Test Street 1', house_number: '1', city: 'Dhaka', state: 'Dhaka', country: 'BD', postal_code: '1207' } } });
    mine = await call('POST', '/users/login', { body: { email: e.USER_EMAIL, password: e.USER_PASSWORD } });
    console.log(`project account registered again -> ${reg.status}; login -> ${mine.status}`);
  }
  if (mine.status === 200) console.log(`invoices of the project account: ${(await call('GET', '/invoices', { token: mine.json.access_token })).json.total}`);
  console.log(`products: ${(await call('GET', '/products')).json.total}`);
  const inv = await call('GET', '/invoices?page=1', { token });
  const newest = inv.json.data.map((i) => i.invoice_number).filter((n) => n.startsWith(`INV-${new Date().getUTCFullYear()}`)).sort().pop();
  console.log(`invoices of all users: ${inv.json.total}; users: ${(await call('GET', '/users?page=1', { token })).json.total}; highest invoice number on page 1: ${newest || '(none of this year on page 1)'}`);
})().catch((err) => { console.log(`SCRIPT ERROR: ${err.message}`); process.exitCode = 1; });
