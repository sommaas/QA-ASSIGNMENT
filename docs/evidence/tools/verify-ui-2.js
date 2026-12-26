// Task A7, browser follow-up: steps of verify-ui.js whose first result was not conclusive.
// Usage: node docs/evidence/tools/verify-ui-2.js > docs/evidence/verify-ui-output-2.txt
// Same rules as verify-ui.js: exploration only, own or throwaway records, nothing secret printed.
require('dotenv').config();
const { chromium } = require('@playwright/test');
const crypto = require('crypto');
const { dump, settle, step, log, t, BASE } = require('./ui-explore.js');

const API = process.env.API_URL;
const stamp = Date.now();
const clean = (s) => String(s || '')
  .replace(/eyJ[A-Za-z0-9_-]{10,}(\.[A-Za-z0-9_-]*)*/g, '<redacted-token>')
  .replace(/"(password|current_password|new_password|new_password_confirmation)":"[^"]*"/g, '"$1":"<redacted>"');
const note = (s) => log(`  ${s}`);
const section = (s) => log(`\n==================== ${s}`);
const pause = (ms) => new Promise((r) => setTimeout(r, ms)); // observation time only
const alerts = async (page) => (await page.locator('[role=alert], .alert, .toast-body, .invalid-feedback, [data-test$="-error"]').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
const isProductQuery = (r) => r.request().method() === 'QUERY' && /\/products$/.test(new URL(r.url()).pathname);
const api = async (method, p, { body, token } = {}) => {
  const h = { Accept: 'application/json' };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  const res = await fetch(API + p, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, json, text };
};
const apiLogin = async (email, password) => (await api('POST', '/users/login', { body: { email, password } })).json.access_token;
function watch(page, pattern) {
  page.on('response', async (r) => {
    const u = r.url(); if (!u.startsWith(API) || r.request().method() === 'OPTIONS') return;
    const p = u.replace(API, ''); if (!pattern.test(p)) return;
    const body = await r.text().catch(() => '');
    log(`  [net] ${r.request().method()} ${p.slice(0, 100)} -> ${r.status()}${r.request().postData() ? '\n       request:  ' + clean(r.request().postData()).slice(0, 380) : ''}\n       response: ${clean(body).replace(/\s+/g, ' ').slice(0, 380)}`);
  });
}

(async () => {
  const browser = await chromium.launch({ channel: 'chromium' });
  log(`# A7 verification in the browser, follow-up\nTarget: ${BASE}\nDate: ${new Date().toISOString()}`);
  const fresh = async (pattern) => { const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: 'en-US' }); const page = await context.newPage(); if (pattern) watch(page, pattern); return { context, page }; };

  section('pagination (Q6)');
  await step('pagination', async () => {
    const { context, page } = await fresh();
    const first = page.waitForResponse(isProductQuery);
    await page.goto(BASE + '/');
    const j1 = await (await first).json();
    await t(page, 'product-name').first().waitFor();
    note(`first load: total=${j1.total} per_page=${j1.per_page} last_page=${j1.last_page} ; products on the page: ${await t(page, 'product-name').count()}`);
    const items = page.locator('ul.pagination li');
    const n = await items.count();
    const wait = page.waitForResponse(isProductQuery);
    await items.nth(n - 2).locator('a, button').click();
    const r = await wait; const j = await r.json();
    await pause(1500);
    note(`click on the last page number -> request ${r.request().postData()} ; answer current_page=${j.current_page} rows=${j.data.length}`);
    note(`page shows ${await t(page, 'product-name').count()} products: ${(await t(page, 'product-name').allInnerTexts()).join(' | ')}`);
    note('pager: ' + await page.evaluate(() => [...document.querySelectorAll('ul.pagination li')].map((li) => `${li.innerText.trim()}${li.classList.contains('disabled') ? '(disabled)' : ''}${li.classList.contains('active') ? '(active)' : ''}`).join(' ')));
    await dump(page, 'a7-pagination-last-page');
    await context.close();
  });

  section('quantity field on the product page (Q8)');
  await step('quantity', async () => {
    const { context, page } = await fresh(/\/carts/);
    await page.goto(BASE + '/'); await t(page, 'product-name').first().waitFor();
    await page.locator('a.card', { hasNot: page.locator('[data-test="out-of-stock"]') }).first().click();
    await t(page, 'add-to-cart').waitFor();
    const qty = t(page, 'quantity');
    note(`start value "${await qty.inputValue()}" ; Decrease disabled = ${await t(page, 'decrease-quantity').isDisabled()}`);
    await t(page, 'decrease-quantity').click({ timeout: 2000 }).catch(() => {});
    note(`after Decrease at 1: "${await qty.inputValue()}"`);
    for (const v of ['100', '0', '-1', '1.5', '99']) { await qty.fill(v); await qty.blur(); await pause(300); note(`value set to "${v}" -> field shows "${await qty.inputValue()}"`); }
    await t(page, 'increase-quantity').click({ timeout: 2000 }).catch(() => {});
    note(`after Increase at 99: "${await qty.inputValue()}" ; Increase disabled = ${await t(page, 'increase-quantity').isDisabled()}`);
    await qty.fill('0'); await t(page, 'add-to-cart').click(); await pause(2500);
    note(`Add to cart with 0 in the field -> messages ${JSON.stringify(await alerts(page))} ; badge "${await t(page, 'cart-quantity').innerText().catch(() => '(none)')}"`);
    await context.close();
  });

  section('registration through the form (Q1, FR-AUTH-05 in the UI)');
  await step('register', async () => {
    const { context, page } = await fresh(/\/users\/(register|login)|postcode-lookup/);
    const email = `qa-verify-ui-${stamp}@example.com`;
    const pw = `Qa7!${crypto.randomBytes(5).toString('hex')}Zx`;
    await page.goto(BASE + '/auth/register'); await t(page, 'register-submit').waitFor();
    note('country options (first 6): ' + JSON.stringify(await t(page, 'country').evaluate((s) => [...s.options].slice(0, 6).map((o) => `${o.value}=${o.text.trim()}`))));
    const fill = async (dob) => {
      await t(page, 'first-name').fill('Verify'); await t(page, 'last-name').fill('Probeui'); await t(page, 'dob').fill(dob);
      await t(page, 'country').selectOption('BD'); await t(page, 'postal_code').fill('1207'); await t(page, 'house_number').fill('1');
      await t(page, 'house_number').blur(); await pause(3000);
      for (const f of ['street', 'city', 'state']) if (!(await t(page, f).inputValue())) await t(page, f).fill('Test');
      await t(page, 'phone').fill('0123456789'); await t(page, 'email').fill(email); await t(page, 'password').fill(pw);
    };
    const y = new Date().getUTCFullYear();
    await fill(`${y - 17}-01-01`);
    note(`address after the lookup: ${JSON.stringify(Object.fromEntries(await Promise.all(['street', 'city', 'state'].map(async (f) => [f, await t(page, f).inputValue()]))))}`);
    await t(page, 'register-submit').click(); await pause(3500);
    note(`17 years old -> url ${new URL(page.url()).pathname} ; messages ${JSON.stringify(await alerts(page))}`);
    await dump(page, 'a7-register-under-18');
    await t(page, 'dob').fill('1990-01-01'); await t(page, 'email').fill('not-an-email'); await t(page, 'email').blur(); await pause(500);
    note(`email "not-an-email" -> messages ${JSON.stringify(await alerts(page))}`);
    await t(page, 'email').fill(email);
    await t(page, 'register-submit').click();
    await page.waitForURL((u) => !u.pathname.endsWith('/auth/register'), { timeout: 15000 }).catch(() => {});
    await settle(page); await pause(1000);
    note(`valid data -> url ${new URL(page.url()).pathname} ; messages ${JSON.stringify(await alerts(page))} ; localStorage keys ${JSON.stringify(await page.evaluate(() => Object.keys(localStorage)))}`);
    await dump(page, 'a7-after-registration');
    if (new URL(page.url()).pathname.endsWith('/auth/login')) {
      await t(page, 'email').fill(email); await t(page, 'password').fill(pw); await t(page, 'login-submit').click();
      await page.waitForURL((u) => !u.pathname.endsWith('/auth/login'), { timeout: 15000 }).catch(() => {});
      note(`login with the new account -> url ${new URL(page.url()).pathname}`);
    }
    const admin = await apiLogin(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    const found = await api('GET', `/users/search?q=${encodeURIComponent(email)}`, { token: admin });
    let n = 0; for (const u of (found.json && found.json.data) || []) if (u.email === email) { n++; note(`cleanup: delete the throwaway user -> ${(await api('DELETE', `/users/${u.id}`, { token: admin })).status}`); }
    if (!n) note('cleanup: no user with this email exists');
    await context.close();
  });

  section('my invoices: status and PDF state (Q17)');
  await step('invoices', async () => {
    const tok = await apiLogin(process.env.USER_EMAIL, process.env.USER_PASSWORD);
    const list = await api('GET', '/invoices', { token: tok });
    note(`checked at ${new Date().toISOString()}`);
    for (const i of list.json.data) {
      const st = await api('GET', `/invoices/${i.invoice_number}/download-pdf-status`, { token: tok });
      note(`${i.invoice_number} created ${i.invoice_date} status ${i.status} (${JSON.stringify(i.status_message)}) total ${i.total} | PDF status call -> ${st.status} ${st.text.slice(0, 80)}`);
    }
  });

  await browser.close();
  log('\n# End of run');
})().catch((e) => { log(`\nSCRIPT ERROR: ${e.stack}`); process.exitCode = 1; });
