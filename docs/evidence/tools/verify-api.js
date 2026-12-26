// Task A7: checks the [verify] items of the SRS that can be answered through the API.
// Usage: node docs/evidence/tools/verify-api.js > docs/evidence/verify-api-output.txt
//
// Safety rules of this script:
// - It writes only to records it creates itself (throwaway users with @example.com
//   addresses, carts, one brand, one order and one message of the project's own account).
// - Attempts to change another person's record are aimed at a throwaway "victim" user,
//   never at a shared demo account and never at the project's own account.
// - Forgot-password is sent only for a throwaway user and for an unknown address.
// - Everything that can be deleted is deleted at the end through the admin API.
// - Passwords and tokens are never printed. Throwaway passwords are generated at run time.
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

async function call(label, method, path, { body, token, base = API, quiet = false } = {}) {
  const h = { Accept: 'application/json' };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  let res; let text = '';
  try {
    res = await fetch(base + path, { method, headers: h, redirect: 'manual', body: body === undefined ? undefined : JSON.stringify(body) });
    text = await res.text();
  } catch (e) { out(`  ${label}: ${method} ${path} -> NETWORK ERROR ${e.message}`); return { status: 0, json: null }; }
  let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
  if (!quiet) out(`  ${label}: ${method} ${path}${body !== undefined ? ' body=' + JSON.stringify(body).slice(0, 300) : ''}\n     -> ${res.status} ${redact(text).slice(0, 320)}${res.headers.get('location') ? ' location=' + res.headers.get('location') : ''}`);
  return { status: res.status, json, headers: res.headers, text };
}
const section = (id, title) => out(`\n=== ${id} — ${title}`);
const verdict = (text) => out(`  RESULT: ${text}`);

const rnd = () => crypto.randomBytes(5).toString('hex');
const THROWAWAY_PW = `Qa7!${rnd()}Zx`;   // generated per run, never printed
const NEW_PW = `Nw4#${rnd()}Ky`;         // generated per run, never printed
const isoYearsAgo = (years, dayShift = 0) => { const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - years); d.setUTCDate(d.getUTCDate() + dayShift); return d.toISOString().slice(0, 10); };
const user = (n, extra = {}) => ({ first_name: 'Verify', last_name: `Probe${n}`, email: `qa-verify-${stamp}-${n}@example.com`, password: THROWAWAY_PW, dob: '1990-01-01', phone: '0123456789', address: { street: 'S 1', house_number: '1', city: 'C', state: 'S', country: 'NL', postal_code: '1234AA' }, ...extra });
const login = async (email, password, label = 'login') => call(label, 'POST', '/users/login', { body: { email, password } });
const tokenOf = (r) => (r.json && r.json.access_token) || null;
const created = { users: [], brands: [], categories: [], products: [] };
const register = async (label, body) => { const r = await call(label, 'POST', '/users/register', { body }); if (r.status === 201 && r.json && r.json.id) created.users.push(r.json.id); return r; };
const getJson = async (path) => (await call('', 'GET', path, { quiet: true })).json;

(async () => {
  out(`# A7 verification through the API\nTarget: ${API}\nDate: ${new Date().toISOString()}`);

  section('Setup / Q26', 'accounts and database reset marker');
  const adminLogin = await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD, 'admin login');
  const admin = tokenOf(adminLogin);
  if (!admin) { out('STOP: admin login failed'); return; }
  const adminMe = await call('admin record', 'GET', '/users/me', { token: admin, quiet: true });
  verdict(`admin created_at = ${adminMe.json && adminMe.json.created_at} (changes when the demo database is reset)`);
  let meLogin = await login(process.env.USER_EMAIL, process.env.USER_PASSWORD, 'project account login');
  if (meLogin.status !== 200) {
    out('  project account not found: registering it again (the database was reset)');
    await call('register project account', 'POST', '/users/register', { body: { first_name: process.env.USER_FIRST_NAME, last_name: process.env.USER_LAST_NAME, email: process.env.USER_EMAIL, password: process.env.USER_PASSWORD, dob: '1995-05-15', phone: '0123456789', address: { street: 'Test Street 1', house_number: '1', city: 'Dhaka', state: 'Dhaka', country: 'BD', postal_code: '1207' } } });
    meLogin = await login(process.env.USER_EMAIL, process.env.USER_PASSWORD, 'project account login');
  }
  const me = tokenOf(meLogin);
  if (!me) { out('STOP: project account login failed'); return; }
  const myUser = (await call('my user', 'GET', '/users/me', { token: me, quiet: true })).json;
  verdict(`project account created_at = ${myUser.created_at}`);
  const page1 = (await getJson('/products')).data;
  const product = page1.find((p) => p.in_stock);

  section('Q2 / FR-AUTH-05', 'age limits at registration');
  await register('exactly 18 years old today', user('a18', { dob: isoYearsAgo(18) }));
  await register('18 years minus 1 day (still 17)', user('a17', { dob: isoYearsAgo(18, 1) }));
  await register('exactly 75 years old', user('a75', { dob: isoYearsAgo(75) }));
  await register('75 years plus 1 day', user('a75p', { dob: isoYearsAgo(75, -1) }));
  await register('76 years old', user('a76', { dob: isoYearsAgo(76) }));
  await register('100 years old', user('a100', { dob: isoYearsAgo(100) }));
  await register('date in the future', user('fut', { dob: isoYearsAgo(-1) }));
  await register('not a date (31-12-1990)', user('nad', { dob: '31-12-1990' }));

  section('Q27 / API-03', 'registration with only the 4 required fields');
  const minimal = user('min'); delete minimal.dob; delete minimal.phone; delete minimal.address;
  await register('no dob, no phone, no address', minimal);

  section('Q28 / FR-AUTH-03', 'password rules (each value is described, not printed)');
  await register('password 8 characters without a digit', user('pw1', { password: 'Abcdef#x' }));
  await register('password 8 characters without a lowercase letter', user('pw2', { password: 'ABCDEF#1' }));
  await register('password 8 characters without an uppercase letter', user('pw3', { password: 'abcdef#1' }));
  await register('password 8 characters without a symbol', user('pw4', { password: 'Abcdefg1' }));
  await register('password 7 characters with all 4 classes', user('pw5', { password: 'Abcd#12' }));
  await register('password exactly 8 characters with all 4 classes', user('pw6', { password: `Qz#4${rnd().slice(0, 4)}` }));

  section('Q3 / FR-AUTH-07', 'email format at registration');
  for (const [n, email] of [['e1', `no-at-sign-${stamp}`], ['e2', `two@@at-${stamp}.example.com`], ['e3', `space in-${stamp}@example.com`], ['e4', `nodomain-${stamp}@`]]) {
    await register(`email "${email}"`, user(n, { email }));
  }

  section('Q45 / FR-ACC-03 / API-15 / I1', 'profile update on a throwaway user');
  const upUser = user('upd');
  const uu = await register('create throwaway user', upUser);
  const upToken = tokenOf(await login(upUser.email, upUser.password));
  if (uu.json && upToken) {
    const baseBody = { first_name: 'Verify', last_name: 'Probeupd', email: upUser.email, dob: '1990-01-01', phone: '0123456789', address: upUser.address };
    await call('update without a password field (I1)', 'PUT', `/users/${uu.json.id}`, { token: upToken, body: { ...baseBody, first_name: 'Changed' } });
    const after = await call('read back', 'GET', '/users/me', { token: upToken, quiet: true });
    verdict(`first name after the update: "${after.json && after.json.first_name}"`);
    await call('first name empty', 'PUT', `/users/${uu.json.id}`, { token: upToken, body: { ...baseBody, first_name: '' } });
    await call('first name 41 characters', 'PUT', `/users/${uu.json.id}`, { token: upToken, body: { ...baseBody, first_name: 'A'.repeat(41) } });
    await call('last name 21 characters', 'PUT', `/users/${uu.json.id}`, { token: upToken, body: { ...baseBody, last_name: 'B'.repeat(21) } });
    await call('phone 25 characters', 'PUT', `/users/${uu.json.id}`, { token: upToken, body: { ...baseBody, phone: '1'.repeat(25) } });
    const dupUser = user('dup'); await register('create a second throwaway user', dupUser);
    await call('email of another existing (throwaway) account', 'PUT', `/users/${uu.json.id}`, { token: upToken, body: { ...baseBody, email: dupUser.email } });
    await call('update without a token', 'PUT', `/users/${uu.json.id}`, { body: baseBody });
  }

  section('Q4 / FR-AUTH-11', 'account lock after failed logins (throwaway user)');
  const lockUser = user('lock');
  const lu = await register('create throwaway user', lockUser);
  let lockedAt = null;
  for (let i = 1; i <= 6; i++) {
    const r = await login(lockUser.email, `Wrong#Pass${i}`, `wrong password attempt ${i}`);
    if (r.status === 423 && !lockedAt) lockedAt = i;
    if (lu.json) { const v = await call('', 'GET', `/users/${lu.json.id}`, { token: admin, quiet: true }); out(`     admin view: failed_login_attempts=${v.json && v.json.failed_login_attempts} enabled=${v.json && v.json.enabled}`); }
  }
  const afterLock = await login(lockUser.email, lockUser.password, 'correct password after the failed attempts');
  verdict(`first 423 at attempt ${lockedAt}; correct password afterwards -> ${afterLock.status}`);

  section('Q35 / FR-AUTH-16', 'disabled account (throwaway user, disabled by the admin)');
  const disUser = user('dis');
  const du = await register('create throwaway user', disUser);
  if (du.json) {
    await call('admin sets enabled=false (PATCH)', 'PATCH', `/users/${du.json.id}`, { token: admin, body: { enabled: false } });
    const v = await call('admin view', 'GET', `/users/${du.json.id}`, { token: admin, quiet: true });
    out(`     admin view: enabled=${v.json && v.json.enabled}`);
    await login(disUser.email, disUser.password, 'login of the disabled user');
  }

  section('Q5 / FR-AUTH-13 / NFR-07', 'forgot password (throwaway user and unknown address only)');
  const fpUser = user('fp');
  await register('create throwaway user', fpUser);
  await call('forgot password, registered email', 'POST', '/users/forgot-password', { body: { email: fpUser.email } });
  await call('forgot password, unknown email', 'POST', '/users/forgot-password', { body: { email: `unknown-${stamp}@example.com` } });
  const oldStill = await login(fpUser.email, fpUser.password, 'old password after forgot-password');
  verdict(`old password still logs in: ${oldStill.status === 200}`);

  section('Q16 / FR-ACC-05 / I2', 'change password (throwaway user)');
  const cpUser = user('cp');
  await register('create throwaway user', cpUser);
  const cpToken = tokenOf(await login(cpUser.email, cpUser.password));
  if (cpToken) {
    await call('wrong current password', 'POST', '/users/change-password', { token: cpToken, body: { current_password: 'Wrong#Pass1', new_password: NEW_PW, new_password_confirmation: NEW_PW } });
    await call('confirmation differs', 'POST', '/users/change-password', { token: cpToken, body: { current_password: cpUser.password, new_password: NEW_PW, new_password_confirmation: `${NEW_PW}x` } });
    await call('weak new password (3 letters)', 'POST', '/users/change-password', { token: cpToken, body: { current_password: cpUser.password, new_password: 'abc', new_password_confirmation: 'abc' } });
    await call('empty body', 'POST', '/users/change-password', { token: cpToken, body: {} });
    await call('valid change', 'POST', '/users/change-password', { token: cpToken, body: { current_password: cpUser.password, new_password: NEW_PW, new_password_confirmation: NEW_PW } });
    const tokenAfter = await call('old token after the change', 'GET', '/users/me', { token: cpToken, quiet: true });
    const oldPw = await login(cpUser.email, cpUser.password, 'login with the old password');
    const newPw = await login(cpUser.email, NEW_PW, 'login with the new password');
    verdict(`old password -> ${oldPw.status}, new password -> ${newPw.status}, token issued before the change -> ${tokenAfter.status}`);
  }

  section('Q8 / Q38 / FR-CART-05 / API-12 / I3', 'cart quantity limits');
  const cart = (await call('create cart', 'POST', '/carts')).json.id;
  await call('add quantity 99', 'POST', `/carts/${cart}`, { body: { product_id: product.id, quantity: 99 } });
  await call('add 1 more of the same product', 'POST', `/carts/${cart}`, { body: { product_id: product.id, quantity: 1 } });
  await call('set quantity 100', 'PUT', `/carts/${cart}/product/quantity`, { body: { product_id: product.id, quantity: 100 } });
  await call('set quantity 1000000', 'PUT', `/carts/${cart}/product/quantity`, { body: { product_id: product.id, quantity: 1000000 } });
  await call('set quantity 1.5', 'PUT', `/carts/${cart}/product/quantity`, { body: { product_id: product.id, quantity: 1.5 } });
  await call('set quantity "abc"', 'PUT', `/carts/${cart}/product/quantity`, { body: { product_id: product.id, quantity: 'abc' } });
  const c = await call('read cart', 'GET', `/carts/${cart}`, { quiet: true });
  verdict(`quantity stored after the attempts: ${c.json && c.json.cart_items && c.json.cart_items[0] && c.json.cart_items[0].quantity}`);
  let oos = page1.find((p) => !p.in_stock);
  for (let pg = 2; !oos && pg <= 6; pg++) oos = ((await getJson(`/products?page=${pg}`)).data || []).find((p) => !p.in_stock);
  if (oos) await call(`add an out-of-stock product (${oos.name})`, 'POST', `/carts/${cart}`, { body: { product_id: oos.id, quantity: 1 } });
  else out('  no out-of-stock product found on pages 1 to 6');
  await call('add to an unknown cart (I3)', 'POST', '/carts/does-not-exist', { body: { product_id: product.id, quantity: 1 } });
  await call('delete cart', 'DELETE', `/carts/${cart}`);

  section('Q42 / Q15 / API-13', 'order validation (project account, own cart)');
  const cart2 = (await call('create cart', 'POST', '/carts')).json.id;
  await call('add 2 items', 'POST', `/carts/${cart2}`, { body: { product_id: product.id, quantity: 2 } });
  const billing = { billing_street: 'Test Street 1', billing_city: 'Dhaka', billing_state: 'Dhaka', billing_country: 'BD', billing_postal_code: '1207', payment_method: 'cash-on-delivery', payment_details: {} };
  await call('order without a token', 'POST', '/invoices', { body: { ...billing, cart_id: cart2 } });
  for (const f of ['billing_street', 'billing_city', 'billing_state', 'billing_country', 'billing_postal_code', 'payment_method']) {
    await call(`order without ${f}`, 'POST', '/invoices', { token: me, body: { ...billing, [f]: undefined, cart_id: cart2 } });
  }
  await call('order with payment_method "bitcoin"', 'POST', '/invoices', { token: me, body: { ...billing, payment_method: 'bitcoin', cart_id: cart2 } });
  await call('order with an unknown cart', 'POST', '/invoices', { token: me, body: { ...billing, cart_id: 'does-not-exist' } });
  const emptyCart = (await call('create empty cart', 'POST', '/carts')).json.id;
  await call('order with an empty cart', 'POST', '/invoices', { token: me, body: { ...billing, cart_id: emptyCart } });
  await call('delete the empty cart', 'DELETE', `/carts/${emptyCart}`);
  const order = await call('valid order', 'POST', '/invoices', { token: me, body: { ...billing, cart_id: cart2 } });
  if (order.json) verdict(`status=${order.status} invoice_number=${order.json.invoice_number} total=${order.json.total} expected=${(2 * product.price).toFixed(2)} matches INV-\\d{10}: ${/^INV-\d{10}$/.test(order.json.invoice_number || '')}`);
  await call('cart after the order (Q15)', 'GET', `/carts/${cart2}`);
  await call('same cart ordered a second time', 'POST', '/invoices', { token: me, body: { ...billing, cart_id: cart2 } });
  const invoiceId = order.json && order.json.id;
  if (invoiceId) {
    const det = await call('my invoice details', 'GET', `/invoices/${invoiceId}`, { token: me, quiet: true });
    out(`     invoice status="${det.json && det.json.status}" lines=${det.json && det.json.invoicelines && det.json.invoicelines.length} keys=${det.json && Object.keys(det.json).join(',')}`);
    await call('PDF status of my invoice (Q17)', 'GET', `/invoices/${order.json.invoice_number}/download-pdf-status`, { token: me });
  }

  section('Q22 / API-14 / API-15 / API-16 / NFR-06', 'data isolation between customers');
  const other = user('iso');
  await register('create second customer (attacker)', other);
  const otherToken = tokenOf(await login(other.email, other.password, 'second customer login'));
  const victim = user('vic');
  const vu = await register('create third customer (victim, throwaway)', victim);
  const victimToken = tokenOf(await login(victim.email, victim.password, 'victim login'));
  if (invoiceId && otherToken) {
    await call('second customer reads my invoice by id', 'GET', `/invoices/${invoiceId}`, { token: otherToken });
    await call('guest reads my invoice by id', 'GET', `/invoices/${invoiceId}`);
    await call('second customer asks the PDF status of my invoice', 'GET', `/invoices/${order.json.invoice_number}/download-pdf-status`, { token: otherToken });
    await call('second customer changes my invoice status (Q44)', 'PUT', `/invoices/${invoiceId}/status`, { token: otherToken, body: { status: 'ON_HOLD', status_message: 'isolation check' } });
    await call('I change my own invoice status with a customer token (Q44)', 'PUT', `/invoices/${invoiceId}/status`, { token: me, body: { status: 'ON_HOLD', status_message: 'isolation check' } });
    await call('guest changes my invoice status (Q44)', 'PUT', `/invoices/${invoiceId}/status`, { body: { status: 'ON_HOLD', status_message: 'isolation check' } });
    const det2 = await call('my invoice afterwards', 'GET', `/invoices/${invoiceId}`, { token: me, quiet: true });
    verdict(`my invoice status afterwards: "${det2.json && det2.json.status}"`);
    await call('admin sets a status outside the list', 'PUT', `/invoices/${invoiceId}/status`, { token: admin, body: { status: 'LOST' } });
    await call('admin sets status_message of 4 characters', 'PUT', `/invoices/${invoiceId}/status`, { token: admin, body: { status: 'ON_HOLD', status_message: 'abcd' } });
    await call('admin sets ON_HOLD with a valid message (Q20)', 'PUT', `/invoices/${invoiceId}/status`, { token: admin, body: { status: 'ON_HOLD', status_message: 'checked by QA' } });
    const det3 = await call('my invoice afterwards', 'GET', `/invoices/${invoiceId}`, { token: me, quiet: true });
    verdict(`my invoice after the admin change: status="${det3.json && det3.json.status}" status_message="${det3.json && det3.json.status_message}"`);
  }
  if (otherToken) {
    const otherList = await call('second customer lists invoices', 'GET', '/invoices', { token: otherToken, quiet: true });
    verdict(`second customer sees ${otherList.json && otherList.json.total} invoices (expected 0)`);
  }
  if (vu.json && otherToken) {
    await call('second customer reads the victim user record', 'GET', `/users/${vu.json.id}`, { token: otherToken });
    await call('second customer updates the victim user record', 'PUT', `/users/${vu.json.id}`, { token: otherToken, body: { first_name: 'Changed', last_name: 'ByOther', email: victim.email, dob: '1990-01-01', phone: '1', address: victim.address } });
    await call('second customer deletes the victim user record', 'DELETE', `/users/${vu.json.id}`, { token: otherToken });
    const vAfter = await call('victim record afterwards (admin view)', 'GET', `/users/${vu.json.id}`, { token: admin, quiet: true });
    verdict(`victim afterwards: status=${vAfter.status} first_name="${vAfter.json && vAfter.json.first_name}" (expected 200 and "Verify")`);
    await call('second customer lists all users', 'GET', '/users', { token: otherToken });
  }
  if (victimToken && otherToken) {
    const fav = await call('victim adds a favourite', 'POST', '/favorites', { token: victimToken, body: { product_id: product.id } });
    if (fav.json && fav.json.id) {
      await call('second customer reads the victim favourite', 'GET', `/favorites/${fav.json.id}`, { token: otherToken });
      await call('second customer deletes the victim favourite', 'DELETE', `/favorites/${fav.json.id}`, { token: otherToken });
      const still = await call('victim favourites afterwards', 'GET', '/favorites', { token: victimToken, quiet: true });
      verdict(`victim favourite still exists: ${Array.isArray(still.json) && still.json.some((f) => f.id === fav.json.id)} (expected true)`);
      await call('victim adds the same favourite again', 'POST', '/favorites', { token: victimToken, body: { product_id: product.id } });
      await call('favourite for an unknown product', 'POST', '/favorites', { token: victimToken, body: { product_id: 'does-not-exist' } });
      await call('victim deletes the favourite', 'DELETE', `/favorites/${fav.json.id}`, { token: victimToken });
    }
  }

  section('Q19 / Q22 / Q44 / FR-CON-03 / API-17', 'contact messages');
  const email = `qa-verify-${stamp}@example.com`;
  await call('message 251 characters', 'POST', '/messages', { body: { name: 'Verify Probe', email, subject: 'webmaster', message: 'x'.repeat(251) } });
  await call('subject 121 characters', 'POST', '/messages', { body: { name: 'Verify Probe', email, subject: 'y'.repeat(121), message: 'x'.repeat(60) } });
  await call('guest message without email', 'POST', '/messages', { body: { name: 'Verify Probe', subject: 'webmaster', message: 'QA check: guest message without an email address. Safe to ignore.' } });
  const msg = await call('valid message sent with my token', 'POST', '/messages', { token: me, body: { subject: 'webmaster', message: 'QA check: a valid message of the project account. Safe to ignore.' } });
  if (msg.json && msg.json.id) {
    await call('second customer reads my message', 'GET', `/messages/${msg.json.id}`, { token: otherToken });
    await call('guest reads my message', 'GET', `/messages/${msg.json.id}`);
    const ol = await call('second customer lists messages', 'GET', '/messages', { token: otherToken, quiet: true });
    verdict(`second customer sees ${ol.json && ol.json.total} messages (expected 0)`);
    const ml = await call('I list my messages', 'GET', '/messages', { token: me, quiet: true });
    verdict(`I see ${ml.json && ml.json.total} messages; keys of one row: ${ml.json && ml.json.data && ml.json.data[0] && Object.keys(ml.json.data[0]).join(',')}`);
    await call('I change the status of my own message with a customer token (Q44)', 'PUT', `/messages/${msg.json.id}/status`, { token: me, body: { status: 'RESOLVED' } });
    await call('second customer changes the status of my message (Q44)', 'PUT', `/messages/${msg.json.id}/status`, { token: otherToken, body: { status: 'RESOLVED' } });
    const m2 = await call('my message afterwards', 'GET', `/messages/${msg.json.id}`, { token: me, quiet: true });
    verdict(`my message status afterwards: "${m2.json && m2.json.status}" (keys: ${m2.json && Object.keys(m2.json).join(',')})`);
  }

  section('Q23 / API-19 / I4', 'payment check');
  const pay = (label, method, details) => call(label, 'POST', '/payment/check', { body: { payment_method: method, payment_details: details } });
  const card = { credit_card_number: '1111-2222-3333-4444', expiration_date: '12/2030', cvv: '123', card_holder_name: 'Test User' };
  await call('empty body', 'POST', '/payment/check', { body: {} });
  await pay('unknown method', 'bitcoin', {});
  await pay('credit card, no details', 'credit-card', {});
  await pay('credit card, 1111-2222-3333-4444, 12/2030, CVV 3 digits', 'credit-card', card);
  await pay('credit card, 16 digits without dashes', 'credit-card', { ...card, credit_card_number: '1111222233334444' });
  await pay('credit card, CVV 2 digits', 'credit-card', { ...card, cvv: '12' });
  await pay('credit card, CVV 4 digits', 'credit-card', { ...card, cvv: '1234' });
  await pay('credit card, CVV 5 digits', 'credit-card', { ...card, cvv: '12345' });
  await pay('credit card, expired 01/2020', 'credit-card', { ...card, expiration_date: '01/2020' });
  await pay('credit card, holder name with a digit', 'credit-card', { ...card, card_holder_name: 'Test User 2' });
  await pay('bank transfer, no details', 'bank-transfer', {});
  await pay('bank transfer, valid shape', 'bank-transfer', { bank_name: 'Test Bank', account_name: 'Test User', account_number: '12345678' });
  await pay('bank transfer, account number with letters', 'bank-transfer', { bank_name: 'Test Bank', account_name: 'Test User', account_number: 'ABC12345' });
  await pay('gift card, no details', 'gift-card', {});
  await pay('gift card, valid shape', 'gift-card', { gift_card_number: 'ABC123456', validation_code: 'XYZ1' });
  await pay('buy now pay later, no details', 'buy-now-pay-later', {});
  await pay('buy now pay later, 3 installments', 'buy-now-pay-later', { monthly_installments: '3' });
  await pay('buy now pay later, 7 installments', 'buy-now-pay-later', { monthly_installments: '7' });

  section('Q24 / Q44 / API-20 / API-22 / I6', 'who may create, change and delete catalog records');
  await call('create brand, no token, empty body', 'POST', '/brands', { body: {} });
  await call('create category, no token, empty body', 'POST', '/categories', { body: {} });
  await call('create product, no token, empty body', 'POST', '/products', { body: {} });
  const brandBody = { name: `QA Verify Brand ${stamp}`, slug: `qa-verify-brand-${stamp}` };
  let b = await call('create brand WITHOUT a token', 'POST', '/brands', { body: brandBody });
  let brandId = b.json && b.json.id;
  let createdBy = 'no token';
  if (!brandId) { b = await call('create brand with a customer token', 'POST', '/brands', { token: me, body: brandBody }); brandId = b.json && b.json.id; createdBy = 'customer token'; }
  if (!brandId) { b = await call('create brand with the admin token', 'POST', '/brands', { token: admin, body: brandBody }); brandId = b.json && b.json.id; createdBy = 'admin token'; }
  verdict(`brand created with: ${brandId ? createdBy : 'nothing worked'}`);
  if (brandId) {
    created.brands.push(brandId);
    await call('duplicate slug', 'POST', '/brands', { token: admin, body: brandBody });
    await call('rename brand WITHOUT a token', 'PUT', `/brands/${brandId}`, { body: { name: `${brandBody.name} renamed`, slug: brandBody.slug } });
    await call('read brand', 'GET', `/brands/${brandId}`);
    await call('delete brand without a token', 'DELETE', `/brands/${brandId}`);
    await call('delete brand with a customer token', 'DELETE', `/brands/${brandId}`, { token: me });
    const del = await call('delete brand with the admin token', 'DELETE', `/brands/${brandId}`, { token: admin });
    if (del.status === 204) created.brands.pop();
    await call('read brand after the delete', 'GET', `/brands/${brandId}`);
  }
  const brands = await getJson('/brands');
  if (Array.isArray(brands) && brands[0]) out(`  (not executed: deleting the in-use demo brand "${brands[0].name}" to see 409 would risk shared data; left as an open question)`);
  await call('delete a product with a customer token (unknown id)', 'DELETE', '/products/does-not-exist', { token: me });
  await call('delete a product without a token (unknown id)', 'DELETE', '/products/does-not-exist');
  await call('delete a user with a customer token (unknown id)', 'DELETE', '/users/does-not-exist', { token: me });
  await call('reports with a customer token', 'GET', '/reports/total-sales-of-years?years=1', { token: me });
  await call('reports without a token', 'GET', '/reports/total-sales-of-years?years=1');

  section('Q43 / API-21 / I9', 'guest checkout');
  const cart3 = (await call('create cart', 'POST', '/carts')).json.id;
  await call('add 1 item', 'POST', `/carts/${cart3}`, { body: { product_id: product.id, quantity: 1 } });
  await call('guest order without guest_email', 'POST', '/invoices/guest', { body: { ...billing, cart_id: cart3, guest_first_name: 'Verify', guest_last_name: 'Guest' } });
  const g = await call('guest order', 'POST', '/invoices/guest', { body: { ...billing, cart_id: cart3, guest_email: email, guest_first_name: 'Verify', guest_last_name: 'Guest' } });
  if (g.json && g.json.id) {
    await call('guest reads the guest invoice', 'GET', `/invoices/${g.json.id}`);
    const mine = await call('my invoice list', 'GET', '/invoices', { token: me, quiet: true });
    verdict(`guest invoice in my list: ${mine.json && mine.json.data && mine.json.data.some((i) => i.id === g.json.id)} (expected false)`);
  }
  await call('delete cart', 'DELETE', `/carts/${cart3}`);

  section('Q30 / FR-CAT-03 / API-09', 'search rule (read only)');
  for (const q of ['hammer', 'Hammer', 'HAMMER', 'ham', 'sledge', 'ledge', 'claw hammer', 'pliers', 'plier', 'zzzznotfound', '']) {
    const r = await call('', 'GET', `/products/search?q=${encodeURIComponent(q)}`, { quiet: true });
    out(`  q="${q}" -> ${r.status} total=${r.json && r.json.total} names=${r.json && r.json.data ? r.json.data.map((p) => p.name).join(' | ').slice(0, 260) : r.text.slice(0, 160)}`);
  }
  const noQ = await call('search without q', 'GET', '/products/search', { quiet: true });
  out(`  no q parameter -> ${noQ.status} ${noQ.text.slice(0, 160)}`);

  section('Q7 / Q31 / Q32 / FR-CAT-06 / FR-CAT-08 / FR-CAT-10', 'filters and sorting (read only)');
  const all = [];
  const first = await getJson('/products?sort=name,asc&page=1');
  all.push(...first.data);
  for (let pg = 2; pg <= first.last_page; pg++) all.push(...(await getJson(`/products?sort=name,asc&page=${pg}`)).data);
  const names = all.map((p) => p.name);
  const sortedCi = [...names].sort((x, y) => x.localeCompare(y, 'en', { sensitivity: 'base' }));
  verdict(`sort=name,asc over ${first.last_page} pages: ${names.length} products (total says ${first.total}); order equals a case-insensitive A-Z sort: ${JSON.stringify(names) === JSON.stringify(sortedCi)}; unique ids: ${new Set(all.map((p) => p.id)).size}`);
  const firstDiff = names.findIndex((n, i) => n !== sortedCi[i]);
  if (firstDiff >= 0) out(`     first difference at position ${firstDiff + 1}: got "${names[firstDiff]}", A-Z sort gives "${sortedCi[firstDiff]}"`);
  const pAsc = []; const pf = await getJson('/products?sort=price,asc&page=1'); pAsc.push(...pf.data);
  for (let pg = 2; pg <= pf.last_page; pg++) pAsc.push(...(await getJson(`/products?sort=price,asc&page=${pg}`)).data);
  verdict(`sort=price,asc over all pages is non-decreasing: ${pAsc.every((p, i) => i === 0 || pAsc[i - 1].price <= p.price)} (min ${pAsc[0].price}, max ${pAsc[pAsc.length - 1].price})`);
  const sample = all[3];
  const exact = await getJson(`/products?between=price,${sample.price},${sample.price}`);
  verdict(`between=price,${sample.price},${sample.price} (the price of "${sample.name}") -> total ${exact.total}, contains it: ${exact.data.some((p) => p.id === sample.id)}`);
  const lo = Math.floor(sample.price); const hi = Math.ceil(sample.price) + 5;
  const range = await getJson(`/products?between=price,${lo},${hi}`);
  const expectRange = all.filter((p) => p.price >= lo && p.price <= hi).length;
  verdict(`between=price,${lo},${hi} -> total ${range.total}; products with ${lo} <= price <= ${hi} in the full list: ${expectRange}`);
  const tree = await getJson('/categories/tree');
  for (const root of tree) {
    const parentTotal = (await getJson(`/products?by_category=${root.id}`)).total;
    let childSum = 0;
    for (const sub of root.sub_categories) childSum += (await getJson(`/products?by_category=${sub.id}`)).total;
    verdict(`category "${root.name}": by_category=<parent id> -> ${parentTotal} products; sum over its ${root.sub_categories.length} sub-categories -> ${childSum}`);
  }
  const rental = await getJson('/products?is_rental=true');
  verdict(`is_rental=true -> total ${rental.total}; all returned have is_rental true: ${rental.data.every((p) => p.is_rental === true)}; default list total ${first.total}; default list contains a rental: ${all.some((p) => p.is_rental)}`);
  const brandF = await getJson(`/products?by_brand=${brands[0].id}`);
  verdict(`by_brand="${brands[0].name}" -> total ${brandF.total}; all returned have that brand: ${brandF.data.every((p) => p.brand && p.brand.id === brands[0].id)}`);
  const beyond = await getJson(`/products?page=${first.last_page + 1}`);
  verdict(`page ${first.last_page + 1} (one beyond the last) -> data length ${beyond.data.length}, from=${beyond.from}`);
  await call('page=0', 'GET', '/products?page=0', { quiet: true }).then((r) => out(`  page=0 -> ${r.status} current_page=${r.json && r.json.current_page} first="${r.json && r.json.data && r.json.data[0] && r.json.data[0].name}"`));
  await call('page=abc', 'GET', '/products?page=abc', { quiet: true }).then((r) => out(`  page=abc -> ${r.status} ${r.text.slice(0, 120)}`));
  await call('sort=name,sideways', 'GET', '/products?sort=name,sideways', { quiet: true }).then((r) => out(`  sort=name,sideways -> ${r.status} ${r.text.slice(0, 160)}`));
  const det = await call('unknown product id', 'GET', '/products/does-not-exist', { quiet: true });
  out(`  unknown product id -> ${det.status} ${det.text.slice(0, 120)}`);
  const rel = await getJson(`/products/${product.id}/related`);
  verdict(`related products of "${product.name}": ${Array.isArray(rel) ? rel.length : 'not an array'}; contains the product itself: ${Array.isArray(rel) && rel.some((p) => p.id === product.id)}; all in the same category: ${Array.isArray(rel) && rel.every((p) => p.category_id === product.category.id || (p.category && p.category.id === product.category.id))}`);

  section('Q25 / NFR-03', 'plain HTTP');
  await call('UI over http', 'GET', '/', { base: 'http://practicesoftwaretesting.com' });
  await call('API over http', 'GET', '/products', { base: 'http://api.practicesoftwaretesting.com' });
  const hd = await call('security headers of the API', 'GET', '/products', { quiet: true });
  out(`  API headers: strict-transport-security=${hd.headers.get('strict-transport-security')} | x-content-type-options=${hd.headers.get('x-content-type-options')} | access-control-allow-origin=${hd.headers.get('access-control-allow-origin')} | x-ratelimit-limit=${hd.headers.get('x-ratelimit-limit')}`);

  section('NFR-01', 'response time of GET /products (30 requests, one at a time)');
  const times = [];
  for (let i = 0; i < 30; i++) { const t0 = Date.now(); const r = await fetch(`${API}/products?page=${1 + (i % 5)}`); await r.text(); times.push(Date.now() - t0); }
  times.sort((x, y) => x - y);
  verdict(`n=${times.length} min=${times[0]} ms median=${times[14]} ms p95=${times[28]} ms max=${times[29]} ms (measured from one client in Bangladesh; includes network time)`);

  section('Cleanup', 'remove everything this script created');
  const admin2 = tokenOf(await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD, 'admin login'));
  for (const id of created.brands) await call('delete brand', 'DELETE', `/brands/${id}`, { token: admin2 });
  let removed = 0; const kept = [];
  for (const id of created.users) { const r = await call('', 'DELETE', `/users/${id}`, { token: admin2, quiet: true }); if (r.status === 204) removed++; else kept.push(`${id} -> ${r.status} ${r.text.slice(0, 100)}`); }
  verdict(`throwaway users created: ${created.users.length}, deleted: ${removed}, not deleted: ${kept.length ? kept.join('; ') : 'none'}`);
  const left = await call('search for leftovers', 'GET', `/users/search?q=qa-verify-${stamp}`, { token: admin2, quiet: true });
  verdict(`users still matching this run's marker: ${left.json && left.json.total}`);

  section('Q21 / API-06 / NFR-05', 'token lifetime (waits 310 seconds)');
  const fresh = tokenOf(await login(process.env.USER_EMAIL, process.env.USER_PASSWORD, 'fresh login'));
  await call('at 0 s', 'GET', '/users/me', { token: fresh, quiet: true }).then((r) => out(`  at 0 s -> ${r.status}`));
  await new Promise((r) => setTimeout(r, 290000));
  await call('at 290 s', 'GET', '/users/me', { token: fresh, quiet: true }).then((r) => out(`  at 290 s -> ${r.status}`));
  await new Promise((r) => setTimeout(r, 20000));
  await call('at 310 s', 'GET', '/users/me', { token: fresh });
  await call('refresh with the expired token', 'GET', '/users/refresh', { token: fresh });
  out('\n# End of run');
})().catch((e) => { out(`\nSCRIPT ERROR: ${e.stack}`); process.exitCode = 1; });
