// Tasks A8 and A9: three small checks that review round DESIGN-R1 asked for.
// Usage: node docs/evidence/tools/design-checks.js > docs/evidence/design-checks-output.txt
//   E1  each of the three engines loads the home page and shows the product cards (ADR 0001; finding 40)
//   E2  does the cart seam need only `cart_id`, or also `cart_quantity`? (seam S4; finding 27)
//   E3  can a throwaway user who placed an order be deleted by the admin? (ADR 0002; finding 33)
// Throwaway records only; no password or token is printed.
require('dotenv').config();
const crypto = require('crypto');
const pw = require('playwright');
const API = process.env.API_URL;
const BASE = process.env.BASE_URL;
const stamp = Date.now();
const redact = (t) => String(t).split(process.env.USER_EMAIL).join('<USER_EMAIL>').replace(/eyJ[A-Za-z0-9_-]{10,}(\.[A-Za-z0-9_-]*)*/g, '<redacted-token>').replace(/"(password)":"[^"]*"/g, '"$1":"<redacted>"');
const out = (s) => console.log(redact(s));
async function call(method, path, { body, token } = {}) {
  const h = { Accept: 'application/json' };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  const res = await fetch(API + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, json, text };
}
const login = async (email, password) => (await call('POST', '/users/login', { body: { email, password } })).json.access_token;
// A product card is the link whose data-test is "product-" followed by the 26-character product ID.
const CARD = /^product-[0-9A-Za-z]{26}$/;
const countCards = (page) => page.evaluate((src) => [...document.querySelectorAll('[data-test]')].filter((e) => new RegExp(src).test(e.getAttribute('data-test'))).length, CARD.source);

(async () => {
  out(`# Design checks for review round DESIGN-R1\nUI: ${BASE}\nAPI: ${API}\nDate: ${new Date().toISOString()}`);
  out(`Playwright ${require('playwright/package.json').version}, Node ${process.version}, ${process.platform}`);

  out('\n=== E1 / NFR-10 — the three engines load the home page (viewport 1366 x 900)');
  for (const name of ['chromium', 'firefox', 'webkit']) {
    try {
      const b = await pw[name].launch();
      const page = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
      const t0 = Date.now();
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-test="product-name"]').first().waitFor({ state: 'visible', timeout: 30000 });
      const ms = Date.now() - t0;
      out(`  ${name} ${b.version()}: title "${await page.title()}"; product cards (data-test = product-<26-character ID>): ${await countCards(page)}; elements with data-test "product-name": ${await page.locator('[data-test="product-name"]').count()}; first card visible ${ms} ms after navigation started (1 run, not a measurement of NFR-02)`);
      await b.close();
    } catch (e) { out(`  ${name}: FAILED ${String(e.message).split('\n')[0]}`); }
  }

  out('\n=== E2 / seam S4, FR-CART-01 — which sessionStorage keys does an injected cart need?');
  const product = (await call('GET', '/products')).json.data.find((p) => p.in_stock);
  const cart = (await call('POST', '/carts')).json.id;
  const add = await call('POST', `/carts/${cart}`, { body: { product_id: product.id, quantity: 3 } });
  out(`  cart made through the API with 1 line, quantity 3 -> ${add.status}`);
  const browser = await pw.chromium.launch();
  for (const [label, keys] of [['cart_id only', { cart_id: cart }], ['cart_id and cart_quantity', { cart_id: cart, cart_quantity: '3' }]]) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript((k) => { for (const [a, b] of Object.entries(k)) if (sessionStorage.getItem(a) === null) sessionStorage.setItem(a, b); }, keys);
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-test="product-name"]').first().waitFor({ state: 'visible', timeout: 30000 });
    const badge = page.locator('[data-test="cart-quantity"]');
    const homeBadge = (await badge.count()) ? (await badge.first().innerText()).trim() : '(no badge element)';
    await page.goto(`${BASE}/checkout`, { waitUntil: 'domcontentloaded' });
    const qty = page.locator('[data-test="product-quantity"]');
    let line = '(no cart line)';
    try { await qty.first().waitFor({ state: 'visible', timeout: 15000 }); line = `line quantity ${await qty.first().inputValue()}`; } catch { /* no line shown */ }
    const cartBadge = (await badge.count()) ? (await badge.first().innerText()).trim() : '(no badge element)';
    const stored = await page.evaluate(() => JSON.stringify({ cart_id: (sessionStorage.getItem('cart_id') || '').length + ' characters', cart_quantity: sessionStorage.getItem('cart_quantity') }));
    out(`  injected ${label}: home page badge "${homeBadge}"; /checkout shows ${line}, badge "${cartBadge}"; sessionStorage afterwards ${stored}`);
    await ctx.close();
  }
  await browser.close();
  out(`  cleanup: delete the cart -> ${(await call('DELETE', `/carts/${cart}`)).status}`);

  out('\n=== E3 / API-20 — admin deletes a throwaway user who placed an order');
  const admin = await login(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
  const password = `Qa9!${crypto.randomBytes(5).toString('hex')}Zx`;
  const user = { first_name: 'Verify', last_name: 'Probeorder', email: `qa-verify-${stamp}-order@example.com`, password, dob: '1990-01-01' };
  const reg = await call('POST', '/users/register', { body: user });
  out(`  register a throwaway customer -> ${reg.status}`);
  const token = await login(user.email, password);
  const L = (await call('GET', '/postcode-lookup?country=BD&postcode=1207&house_number=1')).json;
  const c2 = (await call('POST', '/carts')).json.id;
  await call('POST', `/carts/${c2}`, { body: { product_id: product.id, quantity: 1 } });
  const order = await call('POST', '/invoices', { token, body: { cart_id: c2, billing_street: L.street, billing_city: L.city, billing_state: L.state, billing_country: 'BD', billing_postal_code: '1207', payment_method: 'cash-on-delivery', payment_details: {} } });
  out(`  the throwaway customer places 1 order -> ${order.status} ${order.json && order.json.invoice_number}`);
  await call('DELETE', `/carts/${c2}`);
  const del = await call('DELETE', `/users/${reg.json.id}`, { token: admin });
  out(`  admin deletes that customer: DELETE /users/<id> -> ${del.status} ${del.text.slice(0, 160)}`);
  if (order.json && order.json.id) {
    const inv = await call('GET', `/invoices/${order.json.id}`, { token: admin });
    out(`  the invoice afterwards, read by the admin: ${inv.status}${inv.json ? `, user_id ${inv.json.user_id === null ? 'null' : inv.json.user_id === reg.json.id ? 'still that customer\'s ID' : 'another value'}` : ''}`);
  }
  out('\n# End of run');
})().catch((e) => { out(`SCRIPT ERROR: ${e.stack}`); process.exitCode = 1; });
