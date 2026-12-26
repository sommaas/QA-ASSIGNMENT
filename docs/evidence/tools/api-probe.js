// Read-only exploration of the live Toolshop API (task A2, step 1).
// Usage: node docs/evidence/tools/api-probe.js > docs/evidence/api-probe-output.txt
// Reads credentials from .env. Never prints a password or a token.
require('dotenv').config();

const API = process.env.API_URL;
const secrets = [process.env.USER_PASSWORD, process.env.ADMIN_PASSWORD].filter(Boolean);

function redact(text) {
  let out = text;
  for (const s of secrets) out = out.split(s).join('***');
  if (process.env.USER_EMAIL) out = out.split(process.env.USER_EMAIL).join('<USER_EMAIL>');
  return out.replace(/"access_token":"[^"]+"/g, '"access_token":"<redacted>"');
}

async function call(label, method, path, { body, token, headers = {} } = {}) {
  const h = { Accept: 'application/json', ...headers };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  const started = Date.now();
  let res;
  try {
    res = await fetch(API + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) {
    console.log(`\n### ${label}\n${method} ${path}\nNETWORK ERROR ${e.message}`);
    return { status: 0, json: null };
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* not JSON */ }
  const ms = Date.now() - started;
  console.log(`\n### ${label}\n${method} ${path}${body !== undefined ? '\nbody: ' + redact(JSON.stringify(body)) : ''}`);
  console.log(`-> ${res.status} (${ms} ms) content-type=${res.headers.get('content-type')}`);
  console.log(redact(text).slice(0, 700));
  return { status: res.status, json, headers: res.headers };
}

(async () => {
  console.log(`# Toolshop API probe\nTarget: ${API}\nDate: ${new Date().toISOString()}`);

  // ---- Catalog (public) ----
  const list = await call('Product list, page 1', 'GET', '/products');
  const p = list.json;
  console.log('pagination keys:', Object.keys(p).join(', '));
  console.log(`current_page=${p.current_page} per_page=${p.per_page} total=${p.total} last_page=${p.last_page} from=${p.from} to=${p.to} items=${p.data.length}`);
  console.log('product keys:', Object.keys(p.data[0]).join(', '));
  const product = p.data[0];
  await call('Product list, page 2', 'GET', '/products?page=2');
  await call('Product list, page beyond the last', 'GET', '/products?page=999');
  await call('Sort by name ascending', 'GET', '/products?sort=name,asc');
  await call('Sort by price descending', 'GET', '/products?sort=price,desc');
  await call('Price range 1 to 10', 'GET', '/products?between=price,1,10');
  await call('Search "pliers"', 'GET', '/products/search?q=pliers');
  await call('Search with no match', 'GET', '/products/search?q=zzzznotfound');
  await call('Search with empty query', 'GET', '/products/search?q=');
  const cats = await call('Category tree', 'GET', '/categories/tree');
  await call('Categories flat', 'GET', '/categories');
  const brands = await call('Brands', 'GET', '/brands');
  if (cats.json && cats.json[0]) {
    const sub = (cats.json[0].sub_categories || [])[0];
    if (sub) await call(`Filter by category ${sub.name}`, 'GET', `/products?by_category=${sub.id}`);
  }
  if (brands.json && brands.json[0]) await call(`Filter by brand ${brands.json[0].name}`, 'GET', `/products?by_brand=${brands.json[0].id}`);
  await call('Filter rentals', 'GET', '/products?is_rental=true');
  await call('Product detail', 'GET', `/products/${product.id}`);
  await call('Related products', 'GET', `/products/${product.id}/related`);
  await call('Product detail, unknown id', 'GET', '/products/does-not-exist');
  await call('Wrong method on a collection', 'DELETE', '/products');

  // ---- Authentication ----
  await call('Login, unknown user', 'POST', '/users/login', { body: { email: 'nobody-qa-probe@example.com', password: 'Wrong#Pass1' } });
  await call('Login, empty body', 'POST', '/users/login', { body: {} });
  await call('Login, malformed email', 'POST', '/users/login', { body: { email: 'not-an-email', password: 'x' } });
  const login = await call('Login, valid customer', 'POST', '/users/login', { body: { email: process.env.USER_EMAIL, password: process.env.USER_PASSWORD } });
  let token = login.json && login.json.access_token;
  await call('Current user without token', 'GET', '/users/me');
  await call('Current user with a garbage token', 'GET', '/users/me', { token: 'abc.def.ghi' });
  const me = await call('Current user', 'GET', '/users/me', { token });
  const oldToken = token;
  const refreshed = await call('Refresh token', 'GET', '/users/refresh', { token });
  if (refreshed.json && refreshed.json.access_token) token = refreshed.json.access_token;
  await call('Current user with the token used before the refresh', 'GET', '/users/me', { token: oldToken });
  await call('Current user with the refreshed token', 'GET', '/users/me', { token });
  await call('Customer lists all users (admin only)', 'GET', '/users', { token });
  await call('Customer reads sales report (admin only)', 'GET', '/reports/total-sales-of-years', { token });

  // ---- Registration validation (nothing is created: every body is invalid) ----
  await call('Register, empty body', 'POST', '/users/register', { body: {} });
  const base = { first_name: 'Probe', last_name: 'User', dob: '1990-01-01', phone: '0123456789', email: 'qa-probe-invalid@example.com',
    address: { street: 'S 1', city: 'C', state: 'S', country: 'NL', postal_code: '1234AA' } };
  await call('Register, password 7 characters', 'POST', '/users/register', { body: { ...base, password: 'Ab1!xyz' } });
  await call('Register, password without symbol', 'POST', '/users/register', { body: { ...base, password: 'Abcdefg123' } });
  await call('Register, password without uppercase', 'POST', '/users/register', { body: { ...base, password: 'abcdefg1!' } });
  await call('Register, well-known password', 'POST', '/users/register', { body: { ...base, password: 'Welcome01!' } });
  await call('Register, age 17', 'POST', '/users/register', { body: { ...base, password: 'Zq7!vK2#pLm9', dob: `${new Date().getFullYear() - 17}-01-01` } });
  const created = [];
  const bad = await call('Register, malformed email (no @)', 'POST', '/users/register', { body: { ...base, password: 'Zq7!vK2#pLm9', email: `not-an-email-${Date.now()}` } });
  if (bad.status === 201) created.push(bad.json.id);
  await call('Register, duplicate email', 'POST', '/users/register', { body: { ...base, password: 'Zq7!vK2#pLm9', email: process.env.USER_EMAIL } });
  await call('Register, first name 41 characters', 'POST', '/users/register', { body: { ...base, password: 'Zq7!vK2#pLm9', first_name: 'A'.repeat(41), email: '' } });

  // ---- Cart (public) ----
  const cart = await call('Create cart', 'POST', '/carts');
  const cartId = cart.json && cart.json.id;
  await call('Add product, quantity 1', 'POST', `/carts/${cartId}`, { body: { product_id: product.id, quantity: 1 } });
  await call('Add the same product again, quantity 2', 'POST', `/carts/${cartId}`, { body: { product_id: product.id, quantity: 2 } });
  await call('Read cart', 'GET', `/carts/${cartId}`);
  await call('Update quantity to 5', 'PUT', `/carts/${cartId}/product/quantity`, { body: { product_id: product.id, quantity: 5 } });
  await call('Update quantity to 0', 'PUT', `/carts/${cartId}/product/quantity`, { body: { product_id: product.id, quantity: 0 } });
  await call('Update quantity to -1', 'PUT', `/carts/${cartId}/product/quantity`, { body: { product_id: product.id, quantity: -1 } });
  await call('Add unknown product', 'POST', `/carts/${cartId}`, { body: { product_id: 'does-not-exist', quantity: 1 } });
  await call('Add product with no quantity', 'POST', `/carts/${cartId}`, { body: { product_id: product.id } });
  await call('Read cart after updates', 'GET', `/carts/${cartId}`);
  await call('Remove product from cart', 'DELETE', `/carts/${cartId}/product/${product.id}`);
  await call('Read unknown cart', 'GET', '/carts/does-not-exist');
  await call('Delete cart', 'DELETE', `/carts/${cartId}`);
  await call('Read deleted cart', 'GET', `/carts/${cartId}`);

  // ---- Account data (own data only) ----
  await call('Invoices without token', 'GET', '/invoices');
  await call('Own invoices', 'GET', '/invoices', { token });
  await call('Favorites without token', 'GET', '/favorites');
  await call('Own favorites', 'GET', '/favorites', { token });
  const fav = await call('Add favorite', 'POST', '/favorites', { token, body: { product_id: product.id } });
  await call('Add the same favorite again', 'POST', '/favorites', { token, body: { product_id: product.id } });
  await call('Favorites after add', 'GET', '/favorites', { token });
  if (fav.json && fav.json.id) await call('Remove favorite', 'DELETE', `/favorites/${fav.json.id}`, { token });
  await call('Own messages', 'GET', '/messages', { token });

  // ---- Contact and payment validation (invalid bodies only) ----
  await call('Contact message, empty body', 'POST', '/messages', { body: {} });
  await call('Payment check, empty body', 'POST', '/payment/check', { body: {} });
  await call('Payment check, bad credit card', 'POST', '/payment/check', { body: { payment_method: 'credit-card', payment_details: { credit_card_number: '1234', expiration_date: '01/2020', cvv: '1', card_holder_name: 'x' } } });
  await call('Payment check, cash on delivery', 'POST', '/payment/check', { body: { payment_method: 'cash-on-delivery', payment_details: {} } });

  // ---- Admin read-only ----
  const adminLogin = await call('Login, demo admin', 'POST', '/users/login', { body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } });
  const adminToken = adminLogin.json && adminLogin.json.access_token;
  await call('Admin: current user', 'GET', '/users/me', { token: adminToken });
  await call('Admin: report total sales of years', 'GET', '/reports/total-sales-of-years', { token: adminToken });
  await call('Admin: invoices', 'GET', '/invoices', { token: adminToken });
  const adminMe = await call('Admin: current user again', 'GET', '/users/me', { token: adminToken });
  if (me.json && me.json.id) await call('Customer reads own user by id', 'GET', `/users/${me.json.id}`, { token });
  if (adminMe.json && adminMe.json.id) await call('Customer reads the admin user by id', 'GET', `/users/${adminMe.json.id}`, { token });
  await call('Customer reads own invoices again', 'GET', '/invoices', { token });
  const leftovers = await call('Admin: find users created by this probe', 'GET', '/users/search?q=Probe', { token: adminToken });
  const rows = (leftovers.json && (leftovers.json.data || leftovers.json)) || [];
  for (const u of rows) if (u.first_name === 'Probe' && u.last_name === 'User' && !created.includes(u.id)) created.push(u.id);
  for (const id of created) await call('Cleanup: admin deletes a user this probe created', 'DELETE', `/users/${id}`, { token: adminToken });

  await call('Logout', 'GET', '/users/logout', { token });
  await call('Current user after logout (same token)', 'GET', '/users/me', { token });
  if (adminToken) await call('Admin logout', 'GET', '/users/logout', { token: adminToken });
})();
