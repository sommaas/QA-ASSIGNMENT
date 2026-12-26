// Task A7, fourth run: order validation with an address the API accepts, and invoice PDF isolation.
// Usage: node docs/evidence/tools/verify-api-4.js > docs/evidence/verify-api-output-4.txt
// Own or throwaway records only; no password or token is printed.
require('dotenv').config();
const crypto = require('crypto');
const API = process.env.API_URL;
const stamp = Date.now();
const redact = (t) => String(t).split(process.env.USER_EMAIL).join('<USER_EMAIL>').replace(/eyJ[A-Za-z0-9_-]{10,}(\.[A-Za-z0-9_-]*)*/g, '<redacted-token>').replace(/"(password)":"[^"]*"/g, '"$1":"<redacted>"');
const out = (s) => console.log(redact(s));
async function call(label, method, path, { body, token, quiet = false, raw = false } = {}) {
  const h = { Accept: raw ? '*/*' : 'application/json' };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  const res = await fetch(API + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const buf = Buffer.from(await res.arrayBuffer());
  const text = raw ? `<${buf.length} bytes, content-type ${res.headers.get('content-type')}, starts with "${buf.subarray(0, 5).toString('latin1').replace(/[^\x20-\x7e]/g, '.')}">` : buf.toString('utf8');
  let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
  if (!quiet) out(`  ${label}: ${method} ${path}${body !== undefined ? ' body=' + redact(JSON.stringify(body)).slice(0, 260) : ''}\n     -> ${res.status} ${redact(text).slice(0, 300)}`);
  return { status: res.status, json, text };
}
const login = async (email, password) => (await call('', 'POST', '/users/login', { body: { email, password }, quiet: true })).json.access_token;
(async () => {
  out(`# A7 verification through the API, fourth run\nTarget: ${API}\nDate: ${new Date().toISOString()}`);
  const me = await login(process.env.USER_EMAIL, process.env.USER_PASSWORD);
  const admin = await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
  const product = (await call('', 'GET', '/products', { quiet: true })).json.data.find((p) => p.in_stock);
  const L = (await call('', 'GET', '/postcode-lookup?country=BD&postcode=1207&house_number=1', { quiet: true })).json;
  const good = { billing_street: L.street, billing_city: L.city, billing_state: L.state, billing_country: 'BD', billing_postal_code: '1207', payment_method: 'cash-on-delivery', payment_details: {} };
  const before = (await call('', 'GET', '/invoices', { token: me, quiet: true })).json.total;

  out('\n=== H1 / API-13 — order validation with an address the API accepts');
  const cart = (await call('', 'POST', '/carts', { quiet: true })).json.id;
  await call('', 'POST', `/carts/${cart}`, { body: { product_id: product.id, quantity: 1 }, quiet: true });
  await call('unknown cart', 'POST', '/invoices', { token: me, body: { ...good, cart_id: 'does-not-exist' } });
  await call('no cart_id', 'POST', '/invoices', { token: me, body: { ...good } });
  const empty = (await call('', 'POST', '/carts', { quiet: true })).json.id;
  const e = await call('empty cart', 'POST', '/invoices', { token: me, body: { ...good, cart_id: empty } });
  if (e.json && e.json.id) { const d = await call('', 'GET', `/invoices/${e.json.id}`, { token: me, quiet: true }); out(`     the invoice made from the empty cart: number ${d.json.invoice_number}, lines ${d.json.invoicelines.length}, total ${d.json.total}`); }
  await call('', 'DELETE', `/carts/${empty}`, { quiet: true });
  await call('without billing_state', 'POST', '/invoices', { token: me, body: { ...good, billing_state: undefined, cart_id: cart } });
  await call('without payment_details', 'POST', '/invoices', { token: me, body: { ...good, payment_details: undefined, cart_id: cart } });
  await call('credit card with no details', 'POST', '/invoices', { token: me, body: { ...good, payment_method: 'credit-card', payment_details: {}, cart_id: cart } });
  await call('', 'DELETE', `/carts/${cart}`, { quiet: true });
  const after = (await call('', 'GET', '/invoices', { token: me, quiet: true })).json.total;
  out(`  RESULT: my invoices before ${before}, after ${after}`);

  out('\n=== H2 / API-14 — invoice PDF isolation (my oldest invoice, whose PDF is ready)');
  const mine = (await call('', 'GET', '/invoices', { token: me, quiet: true })).json.data;
  const done = [];
  for (const i of mine) { const s = await call('', 'GET', `/invoices/${i.invoice_number}/download-pdf-status`, { token: me, quiet: true }); if (s.json && s.json.status === 'COMPLETED') done.push(i); }
  const target = done[done.length - 1];
  const pw = `Qa7!${crypto.randomBytes(5).toString('hex')}Zx`;
  const other = { first_name: 'Verify', last_name: 'Probepdf', email: `qa-verify-${stamp}-pdf@example.com`, password: pw, dob: '1990-01-01' };
  const ou = await call('create second customer (throwaway)', 'POST', '/users/register', { body: other, quiet: true });
  const otherToken = await login(other.email, pw);
  if (target) {
    await call(`owner downloads ${target.invoice_number}`, 'GET', `/invoices/${target.invoice_number}/download-pdf`, { token: me, raw: true });
    await call('second customer downloads it', 'GET', `/invoices/${target.invoice_number}/download-pdf`, { token: otherToken, raw: true });
    await call('guest downloads it', 'GET', `/invoices/${target.invoice_number}/download-pdf`, { raw: true });
    await call('second customer asks its PDF status', 'GET', `/invoices/${target.invoice_number}/download-pdf-status`, { token: otherToken });
    await call('PDF status of an invoice number that does not exist', 'GET', '/invoices/INV-0000000000/download-pdf-status', { token: otherToken });
  } else out('  no invoice with a finished PDF found');
  const del = await call('', 'DELETE', `/users/${ou.json.id}`, { token: admin, quiet: true });
  out(`  cleanup: delete the throwaway customer -> ${del.status}`);
  out('\n# End of run');
})().catch((e) => { out(`SCRIPT ERROR: ${e.stack}`); process.exitCode = 1; });
