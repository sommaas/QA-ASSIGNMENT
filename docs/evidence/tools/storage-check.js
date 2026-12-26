// Where does the SPA keep the session and the cart? Does a second login invalidate the first token?
require('dotenv').config();
const { chromium } = require('@playwright/test');
const t = (page, id) => page.locator(`[data-test="${id}"]`);
const mask = (v) => (typeof v === 'string' && v.length > 40 ? `<${v.length} characters, starts "${v.slice(0, 3)}...">` : v);
const stores = (page) => page.evaluate(() => ({ localStorage: Object.fromEntries(Object.entries(localStorage)), sessionStorage: Object.fromEntries(Object.entries(sessionStorage)), cookies: document.cookie }));
const show = (label, s) => console.log(label, JSON.stringify({ localStorage: Object.fromEntries(Object.entries(s.localStorage).map(([k, v]) => [k, mask(v)])), sessionStorage: Object.fromEntries(Object.entries(s.sessionStorage).map(([k, v]) => [k, mask(v)])), cookies: s.cookies ? '<present>' : '' }));
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(process.env.BASE_URL + '/');
  await t(page, 'product-name').first().waitFor();
  show('guest, home:', await stores(page));
  await page.locator('a.card').first().click();
  await t(page, 'add-to-cart').click();
  await page.locator('[role=alert]').first().waitFor();
  show('guest, after add to cart:', await stores(page));
  await page.reload();
  await t(page, 'nav-cart').waitFor({ timeout: 8000 }).then(() => console.log('cart badge after reload: visible, count =', ''), () => console.log('cart badge after reload: NOT visible'));
  console.log('cart badge text after reload:', await t(page, 'cart-quantity').innerText().catch(() => '(none)'));
  await page.goto(process.env.BASE_URL + '/auth/login');
  await t(page, 'email').fill(process.env.USER_EMAIL);
  await t(page, 'password').fill(process.env.USER_PASSWORD);
  await t(page, 'login-submit').click();
  await page.waitForURL(/account/);
  show('customer, after login:', await stores(page));
  console.log('cart badge text after login:', await t(page, 'cart-quantity').innerText().catch(() => '(none)'));
  console.log('context cookies:', (await ctx.cookies()).map((c) => `${c.name}@${c.domain}`).join(', ') || '(none)');
  const page2 = await ctx.newPage();
  await page2.goto(process.env.BASE_URL + '/account');
  await page2.waitForLoadState('networkidle');
  console.log('new tab, same context, /account ->', page2.url().replace(process.env.BASE_URL, ''), '| cart badge:', await t(page2, 'cart-quantity').innerText().catch(() => '(none)'));
  // clean the cart again
  await page.goto(process.env.BASE_URL + '/checkout');
  await page.locator('.btn-danger').first().click().catch(() => {});
  await page.waitForTimeout(1000);
  await browser.close();

  const login = async () => (await (await fetch(process.env.API_URL + '/users/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: process.env.USER_EMAIL, password: process.env.USER_PASSWORD }) })).json()).access_token;
  const me = async (tok) => (await fetch(process.env.API_URL + '/users/me', { headers: { Authorization: 'Bearer ' + tok } })).status;
  const t1 = await login(); const t2 = await login();
  console.log('two logins of one account: first token ->', await me(t1), ', second token ->', await me(t2));
  const payload = JSON.parse(Buffer.from(t1.split('.')[1], 'base64url').toString());
  console.log('token payload keys:', Object.keys(payload).join(', '), '| exp - iat =', payload.exp - payload.iat, 's | role claim:', payload.role);
})();
