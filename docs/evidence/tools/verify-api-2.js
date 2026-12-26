// Task A7, second run: follow-up questions raised by the first run (verify-api-output.txt).
// Usage: node docs/evidence/tools/verify-api-2.js > docs/evidence/verify-api-output-2.txt
// Same safety rules as verify-api.js: own or throwaway records only, cleanup at the end,
// no password or token is printed.
require('dotenv').config();
const crypto = require('crypto');

const API = process.env.API_URL;
const stamp = Date.now();
const secrets = [process.env.USER_PASSWORD, process.env.ADMIN_PASSWORD].filter(Boolean);
const redact = (t) => {
  let o = String(t);
  for (const s of secrets) o = o.split(s).join('***');
  if (process.env.USER_EMAIL) o = o.split(process.env.USER_EMAIL).join('<USER_EMAIL>');
  return o
    .replace(/eyJ[A-Za-z0-9_-]{10,}(\.[A-Za-z0-9_-]*)*/g, '<redacted-token>')
    .replace(/"(password|current_password|new_password|new_password_confirmation)":"[^"]*"/g, '"$1":"<redacted>"');
};
const out = (s) => console.log(redact(s));
async function call(label, method, path, { body, token, quiet = false } = {}) {
  const h = { Accept: 'application/json' };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  const res = await fetch(API + path, { method, headers: h, redirect: 'manual', body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
  if (!quiet) out(`  ${label}: ${method} ${path}${body !== undefined ? ' body=' + redact(JSON.stringify(body)).slice(0, 300) : ''}\n     -> ${res.status} ${redact(text).slice(0, 340)}`);
  return { status: res.status, json, text };
}
const section = (id, title) => out(`\n=== ${id} — ${title}`);
const verdict = (text) => out(`  RESULT: ${text}`);
const rnd = () => crypto.randomBytes(5).toString('hex');
const THROWAWAY_PW = `Qa7!${rnd()}Zx`;
const isoYearsAgo = (years, dayShift = 0) => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - years); d.setUTCDate(d.getUTCDate() + dayShift); return d.toISOString().slice(0, 10); };
const user = (n, extra = {}) => ({ first_name: 'Verify', last_name: `Probe${n}`, email: `qa-verify-${stamp}-${n}@example.com`, password: THROWAWAY_PW, dob: '1990-01-01', phone: '0123456789', address: { street: 'S 1', house_number: '1', city: 'C', state: 'S', country: 'NL', postal_code: '1234AA' }, ...extra });
const login = (email, password, label = 'login') => call(label, 'POST', '/users/login', { body: { email, password }, quiet: true });
const tokenOf = (r) => (r.json && r.json.access_token) || null;
const created = { users: [], categories: [] };
const register = async (label, body, quiet = false) => { const r = await call(label, 'POST', '/users/register', { body, quiet }); if (r.status === 201 && r.json && r.json.id) created.users.push(r.json.id); return r; };

(async () => {
  out(`# A7 verification through the API, second run (follow-up questions)\nTarget: ${API}\nDate: ${new Date().toISOString()}`);
  const admin = tokenOf(await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD));
  const me = tokenOf(await login(process.env.USER_EMAIL, process.env.USER_PASSWORD));
  if (!admin || !me) { out('STOP: login failed'); return; }
  const product = (await call('', 'GET', '/products', { quiet: true })).json.data.find((p) => p.in_stock);

  section('F1 / FR-AUTH-05', 'where exactly are the age limits?');
  for (const [label, dob] of [['18 years and 1 day', isoYearsAgo(18, -1)], ['18 years and 2 days', isoYearsAgo(18, -2)], ['77 years', isoYearsAgo(77)], ['79 years', isoYearsAgo(79)], ['80 years', isoYearsAgo(80)], ['85 years', isoYearsAgo(85)], ['90 years', isoYearsAgo(90)], ['95 years', isoYearsAgo(95)]]) {
    const r = await register(label, user(`age${label.replace(/\D+/g, '-')}`, { dob }), true);
    out(`  ${label} (dob ${dob}) -> ${r.status} ${r.status === 201 ? 'accepted' : r.text.slice(0, 90)}`);
  }

  section('F2 / FR-AUTH-11', 'does a successful login reset the failed-login counter?');
  const lk = user('lock2');
  const lu = await register('create throwaway user', lk, true);
  const view = async () => { const v = await call('', 'GET', `/users/${lu.json.id}`, { token: admin, quiet: true }); return v.json && v.json.failed_login_attempts; };
  for (const [label, pw] of [['wrong 1', 'Wrong#Pass1'], ['wrong 2', 'Wrong#Pass2'], ['correct', lk.password], ['wrong 3', 'Wrong#Pass3'], ['wrong 4', 'Wrong#Pass4'], ['correct', lk.password]]) {
    const r = await login(lk.email, pw);
    out(`  ${label} -> ${r.status} ; failed_login_attempts=${await view()}`);
  }
  await call('admin sets failed_login_attempts=0 on a locked throwaway user', 'PATCH', `/users/${lu.json.id}`, { token: admin, body: { failed_login_attempts: 0 } });
  for (const label of ['wrong 5', 'wrong 6', 'wrong 7', 'wrong 8']) { const r = await login(lk.email, 'Wrong#Pass9'); out(`  ${label} -> ${r.status} ; failed_login_attempts=${await view()}`); }
  await call('admin sets failed_login_attempts=0', 'PATCH', `/users/${lu.json.id}`, { token: admin, body: { failed_login_attempts: 0 } });
  const unlocked = await login(lk.email, lk.password);
  verdict(`after the admin reset the correct password -> ${unlocked.status}`);

  section('F3 / API-13 / FR-CHK-03 / D12', 'which billing address does POST /invoices accept?');
  const look = await call('postcode lookup BD / 1207 / 1', 'GET', '/postcode-lookup?country=BD&postcode=1207&house_number=1');
  const look2 = await call('same lookup again', 'GET', '/postcode-lookup?country=BD&postcode=1207&house_number=1', { quiet: true });
  verdict(`two lookups with the same input give the same answer: ${look.text === look2.text}`);
  const lookNL = await call('postcode lookup NL / 1234AA / 1', 'GET', '/postcode-lookup?country=NL&postcode=1234AA&house_number=1');
  await call('postcode lookup without country', 'GET', '/postcode-lookup?postcode=1207');
  await call('postcode lookup, unknown country ZZ', 'GET', '/postcode-lookup?country=ZZ&postcode=1207&house_number=1');
  const newCart = async (qty = 1) => { const id = (await call('', 'POST', '/carts', { quiet: true })).json.id; await call('', 'POST', `/carts/${id}`, { body: { product_id: product.id, quantity: qty }, quiet: true }); return id; };
  const pay = { payment_method: 'cash-on-delivery', payment_details: {} };
  const L = look.json || {};
  const tryOrder = async (label, billing, cartId) => { const r = await call(label, 'POST', '/invoices', { token: me, body: { ...billing, ...pay, cart_id: cartId } }); return r; };
  const cartA = await newCart(2);
  await tryOrder('real address: Test Street 1, Dhaka, Dhaka, BD, 1207', { billing_street: 'Test Street 1', billing_city: 'Dhaka', billing_state: 'Dhaka', billing_country: 'BD', billing_postal_code: '1207' }, cartA);
  await tryOrder('real address with the country written "Bangladesh"', { billing_street: 'Test Street 1', billing_city: 'Dhaka', billing_state: 'Dhaka', billing_country: 'Bangladesh', billing_postal_code: '1207' }, cartA);
  await tryOrder('Amsterdam, Noord-Holland, NL, 1012AB', { billing_street: 'Damrak 1', billing_city: 'Amsterdam', billing_state: 'Noord-Holland', billing_country: 'NL', billing_postal_code: '1012AB' }, cartA);
  await tryOrder('New York, New York, US, 10001', { billing_street: '5th Avenue 1', billing_city: 'New York', billing_state: 'New York', billing_country: 'US', billing_postal_code: '10001' }, cartA);
  await tryOrder('lookup city and state, own street', { billing_street: 'Test Street 1', billing_city: L.city, billing_state: L.state, billing_country: 'BD', billing_postal_code: '1207' }, cartA);
  const ok = await tryOrder('the exact lookup answer', { billing_street: L.street, billing_city: L.city, billing_state: L.state, billing_country: 'BD', billing_postal_code: '1207' }, cartA);
  let invoice = ok.status === 201 ? ok.json : null;
  if (!invoice) {
    const list = await call('my invoices', 'GET', '/invoices', { token: me, quiet: true });
    invoice = list.json && list.json.data && list.json.data[0];
    out(`  no new invoice; using my existing invoice ${invoice && invoice.invoice_number} for the next checks`);
  } else verdict(`status 201, invoice ${invoice.invoice_number}, subtotal ${invoice.subtotal}, total ${invoice.total}, expected ${(2 * product.price).toFixed(2)}`);
  const afterCart = await call('cart after the order (Q15)', 'GET', `/carts/${cartA}`, { quiet: true });
  verdict(`cart after the order: status ${afterCart.status}, items ${afterCart.json && afterCart.json.cart_items ? afterCart.json.cart_items.length : 'n/a'}`);
  if (ok.status === 201) {
    const again = await tryOrder('the same cart ordered a second time', { billing_street: L.street, billing_city: L.city, billing_state: L.state, billing_country: 'BD', billing_postal_code: '1207' }, cartA);
    verdict(`second order with the same cart -> ${again.status}${again.json && again.json.invoice_number ? ' invoice ' + again.json.invoice_number : ''}`);
  }
  await call('', 'DELETE', `/carts/${cartA}`, { quiet: true });

  section('F4 / API-14 / API-22 / NFR-06', 'invoice isolation and order status changes');
  const other = user('iso2');
  await register('create second customer', other, true);
  const otherToken = tokenOf(await login(other.email, other.password));
  if (invoice && otherToken) {
    const mine = await call('my invoice details', 'GET', `/invoices/${invoice.id}`, { token: me, quiet: true });
    out(`  my invoice: status="${mine.json && mine.json.status}" lines=${mine.json && mine.json.invoicelines && mine.json.invoicelines.length} payment=${JSON.stringify(mine.json && mine.json.payment)}`);
    out(`  keys: ${mine.json && Object.keys(mine.json).join(', ')}`);
    await call('second customer reads my invoice by id', 'GET', `/invoices/${invoice.id}`, { token: otherToken });
    await call('guest reads my invoice by id', 'GET', `/invoices/${invoice.id}`);
    await call('PDF status of my invoice, my token (Q17)', 'GET', `/invoices/${invoice.invoice_number}/download-pdf-status`, { token: me });
    await call('PDF status of my invoice, second customer', 'GET', `/invoices/${invoice.invoice_number}/download-pdf-status`, { token: otherToken });
    await call('second customer sets my invoice to ON_HOLD', 'PUT', `/invoices/${invoice.id}/status`, { token: otherToken, body: { status: 'ON_HOLD', status_message: 'isolation check' } });
    let s = await call('', 'GET', `/invoices/${invoice.id}`, { token: me, quiet: true });
    verdict(`status after the second customer's call: "${s.json && s.json.status}"`);
    await call('guest sets my invoice to AWAITING_SHIPMENT', 'PUT', `/invoices/${invoice.id}/status`, { body: { status: 'AWAITING_SHIPMENT', status_message: 'isolation check' } });
    await call('I set my own invoice to COMPLETED (customer token)', 'PUT', `/invoices/${invoice.id}/status`, { token: me, body: { status: 'COMPLETED', status_message: 'isolation check' } });
    s = await call('', 'GET', `/invoices/${invoice.id}`, { token: me, quiet: true });
    verdict(`status after my own call: "${s.json && s.json.status}"`);
    await call('admin sets a status outside the list (LOST)', 'PUT', `/invoices/${invoice.id}/status`, { token: admin, body: { status: 'LOST' } });
    await call('admin sets ON_HOLD with a 4-character message', 'PUT', `/invoices/${invoice.id}/status`, { token: admin, body: { status: 'ON_HOLD', status_message: 'abcd' } });
    await call('admin sets ON_HOLD with a 51-character message', 'PUT', `/invoices/${invoice.id}/status`, { token: admin, body: { status: 'ON_HOLD', status_message: 'a'.repeat(51) } });
    await call('admin sets SHIPPED with a valid message', 'PUT', `/invoices/${invoice.id}/status`, { token: admin, body: { status: 'SHIPPED', status_message: 'checked by QA' } });
    s = await call('', 'GET', `/invoices/${invoice.id}`, { token: me, quiet: true });
    verdict(`status after the admin call: "${s.json && s.json.status}", status_message "${s.json && s.json.status_message}"`);
    await call('admin moves it back from SHIPPED to AWAITING_FULFILLMENT', 'PUT', `/invoices/${invoice.id}/status`, { token: admin, body: { status: 'AWAITING_FULFILLMENT', status_message: 'checked by QA' } });
    await call('second customer patches my invoice (PATCH /invoices/{id})', 'PATCH', `/invoices/${invoice.id}`, { token: otherToken, body: { billing_city: 'Changed' } });
    s = await call('', 'GET', `/invoices/${invoice.id}`, { token: me, quiet: true });
    verdict(`my invoice afterwards: status "${s.json && s.json.status}", billing_city "${s.json && s.json.billing_city}"`);
    const sr = await call('', 'GET', '/invoices/search?q=INV', { token: otherToken, quiet: true });
    out(`  second customer searches invoices for "INV" -> ${sr.status} total=${sr.json && sr.json.total} ; rows that belong to someone else: ${sr.json && sr.json.data ? sr.json.data.filter((i) => i.user_id !== created.users[created.users.length - 1]).length : 'n/a'}`);
  }

  section('F5 / API-15', 'another customer updates a user record with a valid body');
  const victim = user('vic2');
  const vu = await register('create victim (throwaway)', victim, true);
  if (vu.json && otherToken) {
    await call('second customer updates the victim record', 'PUT', `/users/${vu.json.id}`, { token: otherToken, body: { first_name: 'Changed', last_name: 'ByOther', email: victim.email, dob: '1990-01-01', phone: '0123456789', address: victim.address } });
    await call('second customer patches the victim record', 'PATCH', `/users/${vu.json.id}`, { token: otherToken, body: { first_name: 'Patched' } });
    await call('second customer patches enabled=false on the victim', 'PATCH', `/users/${vu.json.id}`, { token: otherToken, body: { enabled: false } });
    await call('second customer patches its own role to admin', 'PATCH', `/users/${created.users[created.users.length - 2]}`, { token: otherToken, body: { role: 'admin' } });
    const v = await call('', 'GET', `/users/${vu.json.id}`, { token: admin, quiet: true });
    verdict(`victim afterwards: first_name "${v.json && v.json.first_name}", enabled ${v.json && v.json.enabled} (expected "Verify", true)`);
    const o = await call('', 'GET', '/users/me', { token: otherToken, quiet: true });
    const oAdmin = await call('', 'GET', '/users', { token: otherToken, quiet: true });
    verdict(`second customer afterwards: role "${o.json && o.json.role}" ; GET /users with its token -> ${oAdmin.status} (expected 403)`);
  }

  section('F6 / API-17 / API-22', 'another customer changes or answers my message');
  const msg = await call('I send a message', 'POST', '/messages', { token: me, body: { subject: 'webmaster', message: 'QA check: second message of the project account. Safe to ignore.' } });
  if (msg.json && msg.json.id && otherToken) {
    await call('second customer sets my message to IN_PROGRESS', 'PUT', `/messages/${msg.json.id}/status`, { token: otherToken, body: { status: 'IN_PROGRESS' } });
    let m = await call('', 'GET', `/messages/${msg.json.id}`, { token: me, quiet: true });
    verdict(`my message status after the second customer's call: "${m.json && m.json.status}" (was "NEW")`);
    await call('guest sets my message to ON_HOLD', 'PUT', `/messages/${msg.json.id}/status`, { body: { status: 'ON_HOLD' } });
    await call('status outside the list', 'PUT', `/messages/${msg.json.id}/status`, { token: admin, body: { status: 'LOST' } });
    await call('second customer replies to my message', 'POST', `/messages/${msg.json.id}/reply`, { token: otherToken, body: { message: 'QA check: reply by another customer.' } });
    await call('I reply to my own message', 'POST', `/messages/${msg.json.id}/reply`, { token: me, body: { message: 'QA check: reply by the owner.' } });
    m = await call('', 'GET', `/messages/${msg.json.id}`, { token: me, quiet: true });
    verdict(`my message afterwards: status "${m.json && m.json.status}", replies ${m.json && m.json.replies && m.json.replies.length} ${JSON.stringify((m.json && m.json.replies || []).map((r) => ({ message: r.message, by_me: r.user_id === msg.json.user_id })))}`);
    const adminView = await call('admin reads my message', 'GET', `/messages/${msg.json.id}`, { token: admin, quiet: true });
    out(`  admin reads my message -> ${adminView.status} keys ${adminView.json && Object.keys(adminView.json).join(',')}`);
  }

  section('F7 / API-22 / D20', 'catalog writes without a token (own category; unknown IDs for products)');
  const catBody = { name: `QA Verify Category ${stamp}`, slug: `qa-verify-category-${stamp}` };
  const c = await call('create category WITHOUT a token', 'POST', '/categories', { body: catBody });
  if (c.json && c.json.id) {
    created.categories.push(c.json.id);
    await call('rename category WITHOUT a token', 'PUT', `/categories/${c.json.id}`, { body: { ...catBody, name: `${catBody.name} renamed` } });
    await call('delete category without a token', 'DELETE', `/categories/${c.json.id}`);
    await call('delete category with a customer token', 'DELETE', `/categories/${c.json.id}`, { token: me });
    const d = await call('delete category with the admin token', 'DELETE', `/categories/${c.json.id}`, { token: admin });
    if (d.status === 204) created.categories.pop();
  }
  await call('update an unknown product WITHOUT a token', 'PUT', '/products/does-not-exist', { body: { name: 'x' } });
  await call('patch an unknown product WITHOUT a token', 'PATCH', '/products/does-not-exist', { body: { name: 'x' } });
  await call('update an unknown brand WITHOUT a token', 'PUT', '/brands/does-not-exist', { body: { name: 'x', slug: 'x' } });
  out('  (not executed: creating a product without a token. A product would show in the shared catalog; the empty-body call in run 1 already returned 422 instead of 401.)');

  section('F8 / API-21', 'guest checkout with an address the API accepts');
  const cartG = await newCart(1);
  const g = await call('guest order', 'POST', '/invoices/guest', { body: { billing_street: L.street, billing_city: L.city, billing_state: L.state, billing_country: 'BD', billing_postal_code: '1207', ...pay, cart_id: cartG, guest_email: `qa-verify-${stamp}@example.com`, guest_first_name: 'Verify', guest_last_name: 'Guest' } });
  if (g.json && g.json.id) {
    out(`  guest invoice keys: ${Object.keys(g.json).join(', ')}`);
    await call('guest reads the guest invoice by id', 'GET', `/invoices/${g.json.id}`);
    await call('I read the guest invoice by id', 'GET', `/invoices/${g.json.id}`, { token: me });
    const mineList = await call('', 'GET', '/invoices', { token: me, quiet: true });
    verdict(`guest invoice in my list: ${mineList.json.data.some((i) => i.id === g.json.id)} (expected false)`);
  }
  await call('', 'DELETE', `/carts/${cartG}`, { quiet: true });

  section('F9 / API-12', 'quantity limits on "add to cart"');
  const cartQ = (await call('', 'POST', '/carts', { quiet: true })).json.id;
  await call('add quantity 100 in one call', 'POST', `/carts/${cartQ}`, { body: { product_id: product.id, quantity: 100 } });
  await call('add quantity 0', 'POST', `/carts/${cartQ}`, { body: { product_id: product.id, quantity: 0 } });
  await call('add quantity -5', 'POST', `/carts/${cartQ}`, { body: { product_id: product.id, quantity: -5 } });
  await call('add quantity 1.5', 'POST', `/carts/${cartQ}`, { body: { product_id: product.id, quantity: 1.5 } });
  const cq = await call('', 'GET', `/carts/${cartQ}`, { quiet: true });
  verdict(`cart afterwards: ${JSON.stringify((cq.json.cart_items || []).map((i) => i.quantity))}`);
  await call('', 'DELETE', `/carts/${cartQ}`, { quiet: true });

  section('F10 / API-19', 'gift card format');
  for (const [n, code] of [['1234567890123456', '1234'], ['ABCD1234EFGH5678', 'AB12'], ['abcd1234efgh5678', 'ab12'], ['1234-5678-9012-3456', '1234'], ['123456789012345', '1234'], ['1234567890123456', '123']]) {
    const r = await call('', 'POST', '/payment/check', { body: { payment_method: 'gift-card', payment_details: { gift_card_number: n, validation_code: code } }, quiet: true });
    out(`  gift card "${n}" / code "${code}" -> ${r.status} ${r.status === 200 ? '' : JSON.stringify(r.json && r.json.errors)}`);
  }
  for (const m of ['0', '1', '3', '6', '9', '12', '13', 'abc']) { const r = await call('', 'POST', '/payment/check', { body: { payment_method: 'buy-now-pay-later', payment_details: { monthly_installments: m } }, quiet: true }); out(`  buy now pay later, installments "${m}" -> ${r.status} ${r.status === 200 ? '' : JSON.stringify(r.json && r.json.errors)}`); }
  for (const [label, d] of [['bank name with a digit', { bank_name: 'Bank 1', account_name: 'Test User', account_number: '12345678' }], ['account name with a digit', { bank_name: 'Test Bank', account_name: 'User 1', account_number: '12345678' }], ['expiry 12/30 (2-digit year)', null]]) {
    const r = d ? await call('', 'POST', '/payment/check', { body: { payment_method: 'bank-transfer', payment_details: d }, quiet: true })
      : await call('', 'POST', '/payment/check', { body: { payment_method: 'credit-card', payment_details: { credit_card_number: '1111-2222-3333-4444', expiration_date: '12/30', cvv: '123', card_holder_name: 'Test User' } }, quiet: true });
    out(`  ${label} -> ${r.status} ${r.status === 200 ? '' : JSON.stringify(r.json && r.json.errors)}`);
  }

  section('F11 / FR-CAT-03', 'search: why does "ham" find Sledgehammer and "hammer" not?');
  for (const q of ['ham', 'hamm', 'hamme', 'hammer', 'sledgehammer', 'sledgeham', 'mer', 'edge', 'steel', 'wrench', 'adjustable wrench', 'wrench adjustable']) {
    const r = await call('', 'GET', `/products/search?q=${encodeURIComponent(q)}`, { quiet: true });
    out(`  q="${q}" -> total=${r.json && r.json.total} ${r.json && r.json.data ? r.json.data.map((p) => p.name).join(' | ').slice(0, 200) : ''}`);
  }
  const sl = await call('', 'GET', '/products/search?q=sledge', { quiet: true });
  if (sl.json && sl.json.data[0]) out(`  Sledgehammer description: "${sl.json.data[0].description.slice(0, 260)}"`);

  section('Cleanup', 'remove everything this script created');
  for (const id of created.categories) await call('delete category', 'DELETE', `/categories/${id}`, { token: admin });
  let removed = 0; const kept = [];
  for (const id of created.users) { const r = await call('', 'DELETE', `/users/${id}`, { token: admin, quiet: true }); if (r.status === 204) removed++; else kept.push(`${id} -> ${r.status} ${r.text.slice(0, 120)}`); }
  verdict(`throwaway users created: ${created.users.length}, deleted: ${removed}, not deleted: ${kept.length ? kept.join('; ') : 'none'}`);
  out('\n# End of run');
})().catch((e) => { out(`\nSCRIPT ERROR: ${e.stack}`); process.exitCode = 1; });
