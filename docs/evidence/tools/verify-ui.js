// Task A7: checks the [verify] items of the SRS that need the browser.
// Usage: node docs/evidence/tools/verify-ui.js [step-name ...] > docs/evidence/verify-ui-output.txt
// Screenshots go to docs/evidence/screens/a7-*.png. The network log printed here is the same
// information as the DevTools Network tab: method, path, status, request body, response body.
//
// This is an exploration tool, not a test: it records what the app does and asserts nothing.
// It writes only to records it creates (one throwaway user, one brand, one order and one
// contact message of the project's own account) and removes what can be removed.
// Passwords, tokens and the account email are never printed.
require('dotenv').config();
const { chromium } = require('@playwright/test');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { dump, loginUi, settle, step, log, t, BASE } = require('./ui-explore.js');

const API = process.env.API_URL;
const stamp = Date.now();
const only = process.argv.slice(2);
const ULID = /[0-9A-HJKMNP-TV-Z]{26}/gi;
const clean = (s) => String(s || '')
  .replace(/eyJ[A-Za-z0-9_-]{10,}(\.[A-Za-z0-9_-]*)*/g, '<redacted-token>')
  .replace(/"(password|current_password|new_password|new_password_confirmation)":"[^"]*"/g, '"$1":"<redacted>"');
const started = Date.now();
const secs = () => `${String(Math.round((Date.now() - started) / 1000)).padStart(4, ' ')} s`;
const section = (title) => log(`\n==================== ${title}`);
const note = (s) => log(`  ${s}`);
const pause = (ms) => new Promise((r) => setTimeout(r, ms)); // observation time only; the test framework uses no fixed waits

// DevTools-style network log for one page.
const DETAIL = /\/(invoices|payment\/check|users\/register|users\/refresh|users\/login|users\/logout|messages|brands|carts|postcode-lookup|favorites)/;
function watch(page, tag) {
  page.on('response', async (r) => {
    const u = r.url();
    if (!u.startsWith(API)) return;
    const req = r.request();
    if (req.method() === 'OPTIONS') return;
    const p = u.replace(API, '');
    let line = `  [net ${tag} ${secs()}] ${req.method()} ${p.slice(0, 110)} -> ${r.status()}`;
    if (DETAIL.test(p) || r.status() >= 400) {
      const body = await r.text().catch(() => '');
      if (req.postData()) line += `\n       request:  ${clean(req.postData()).slice(0, 420)}`;
      line += `\n       response: ${clean(body).replace(/\s+/g, ' ').slice(0, 420)}`;
    }
    log(line);
  });
}
async function newPage(browser, tag, init) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: 'en-US' });
  if (init) await context.addInitScript(init.fn, init.arg);
  const page = await context.newPage();
  watch(page, tag);
  return { context, page };
}
const api = async (method, p, { body, token } = {}) => {
  const h = { Accept: 'application/json' };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  const res = await fetch(API + p, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text(); let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, json, text };
};
const apiLogin = async (email, password) => (await api('POST', '/users/login', { body: { email, password } })).json.access_token;
const alerts = async (page) => (await page.locator('[role=alert], .alert, .toast-body, .invalid-feedback, [data-test$="-error"]').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
const toast = async (page, ms = 8000) => { await page.locator('[role=alert]').first().waitFor({ timeout: ms }).catch(() => {}); return alerts(page); };
const storage = (page) => page.evaluate(() => ({ local: Object.keys(localStorage), session: Object.fromEntries(Object.entries(sessionStorage).map(([k, v]) => [k, v.length > 40 ? `${v.slice(0, 12)}…(${v.length})` : v])) }));
const run = async (name, fn) => { if (only.length && !only.includes(name)) return; section(name); await step(name, fn); };
const openFirstInStock = async (page, index = 0) => {
  await page.goto(BASE + '/');
  await t(page, 'product-name').first().waitFor();
  await page.locator('a.card', { hasNot: page.locator('[data-test="out-of-stock"]') }).nth(index).click();
  await t(page, 'add-to-cart').waitFor();
  return (await t(page, 'product-name').innerText()).trim();
};

(async () => {
  const browser = await chromium.launch({ channel: 'chromium' });
  log(`# A7 verification in the browser\nTarget: ${BASE}\nDate: ${new Date().toISOString()}\nBrowser: Chromium ${browser.version()}, 1366 x 900`);
  let orderNumber = null;

  // ------------------------------------------------------------------ guest
  await run('guest-redirects', async () => { // Q39, Q9, Q46
    const { context, page } = await newPage(browser, 'guest');
    for (const url of ['/account', '/account/profile', '/account/invoices', '/account/favorites', '/account/messages', '/admin/dashboard', '/admin/users', '/admin/orders', '/admin/brands']) {
      await page.goto(BASE + url); await settle(page);
      note(`guest opens ${url} -> ends on ${new URL(page.url()).pathname}`);
    }
    await dump(page, 'a7-guest-admin-brands-redirect');
    await page.goto(BASE + '/product/does-not-exist'); await settle(page); await pause(1500);
    note(`guest opens /product/does-not-exist -> ends on ${new URL(page.url()).pathname}`);
    await dump(page, 'a7-unknown-product');
    note('visible text: ' + (await page.locator('app-root').innerText()).replace(/\s+/g, ' ').slice(0, 300));
    await page.goto(BASE + '/this-page-does-not-exist'); await settle(page);
    note(`guest opens /this-page-does-not-exist -> ends on ${new URL(page.url()).pathname}`);
    await context.close();
  });

  await run('catalog', async () => { // Q6, Q7, Q33
    const { context, page } = await newPage(browser, 'catalog');
    await page.goto(BASE + '/');
    await t(page, 'product-name').first().waitFor();
    const pager = async () => page.evaluate(() => [...document.querySelectorAll('ul.pagination li')].map((li) => `${li.innerText.trim()}${li.classList.contains('disabled') ? '(disabled)' : ''}${li.classList.contains('active') ? '(active)' : ''}`).join(' '));
    note(`pagination on page 1: ${await pager()}`);
    await dump(page, 'a7-pagination-first-page');
    const pages = await page.locator('ul.pagination li').count();
    await page.locator('ul.pagination li').nth(pages - 2).locator('a, button').click();
    await settle(page); await t(page, 'product-name').first().waitFor();
    note(`pagination on the last page: ${await pager()} ; products shown: ${await t(page, 'product-name').count()}`);
    await dump(page, 'a7-pagination-last-page');
    await t(page, 'pagination-next').click({ timeout: 3000 }).catch((e) => note(`click on » at the last page: ${e.message.split('\n')[0]}`));
    await settle(page);
    note(`after clicking » on the last page: ${await pager()}`);

    await page.goto(BASE + '/'); await t(page, 'product-name').first().waitFor();
    const q = page.waitForResponse((r) => r.request().method() === 'QUERY' && /\/products$/.test(new URL(r.url()).pathname));
    await page.getByLabel('Hand Tools', { exact: true }).check();
    const r = await q; await settle(page);
    note(`tick parent category "Hand Tools" -> request body ${String(r.request().postData()).replace(ULID, '<id>')} ; total=${(await r.json()).total}`);
    note(`checked boxes afterwards: ${(await page.locator('input[type=checkbox]:checked').evaluateAll((els) => els.map((e) => (e.closest('label') || e.parentElement).innerText.trim()))).join(', ')}`);
    note(`categories of the products shown: ${[...new Set((await r.json()).data.map((p) => p.category.name))].join(', ')}`);
    await dump(page, 'a7-filter-parent-category');

    await page.goto(BASE + '/'); await t(page, 'product-name').first().waitFor();
    await t(page, 'compare-btn').nth(0).click(); await t(page, 'compare-btn').nth(1).click();
    await pause(800);
    note('compare bar text: ' + (await page.locator('[class*="compar"]').allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean).join(' || ').slice(0, 300));
    await dump(page, 'a7-compare-bar');
    const compareNow = page.getByRole('button', { name: /compare now/i }).or(page.getByRole('link', { name: /compare now/i })).first();
    if (await compareNow.count()) { await compareNow.click(); await settle(page); await pause(1000); note(`"Compare Now" -> ${new URL(page.url()).pathname}`); await dump(page, 'a7-compare-page'); note('compare page text: ' + (await page.locator('app-root').innerText()).replace(/\s+/g, ' ').slice(0, 500)); } else note('no "Compare Now" control found');
    await page.goto(BASE + '/'); await t(page, 'product-name').first().waitFor();
    if (await t(page, 'clear-comparison').count()) { await t(page, 'clear-comparison').click(); await pause(500); note(`after "Clear All": clear button visible = ${await t(page, 'clear-comparison').isVisible().catch(() => false)}`); } else note('after going back to home the comparison bar is not shown');
    await context.close();
  });

  await run('quantity-and-cart', async () => { // Q8, Q40, Q11
    const { context, page } = await newPage(browser, 'cart');
    const nameA = await openFirstInStock(page, 0);
    const qty = t(page, 'quantity');
    for (const v of ['100', '0', '-1', '1.5', 'abc']) {
      await qty.fill('').catch(() => {}); await qty.pressSequentially(v); await qty.blur();
      note(`product page: typed "${v}" -> field shows "${await qty.inputValue()}" ; Add to cart disabled = ${await t(page, 'add-to-cart').isDisabled()}`);
    }
    await qty.fill('100'); await qty.blur();
    await t(page, 'add-to-cart').click();
    note(`Add to cart with 100 typed -> messages: ${JSON.stringify(await toast(page))}`);
    await dump(page, 'a7-product-quantity-100');
    await pause(4500);
    await qty.fill('2'); await qty.blur();
    await t(page, 'add-to-cart').click(); await toast(page);
    note(`after adding "${nameA}": badge = "${await t(page, 'cart-quantity').innerText().catch(() => '(none)')}" ; storage = ${JSON.stringify((await storage(page)).session)}`);
    const nameB = await openFirstInStock(page, 1);
    await t(page, 'add-to-cart').click(); await toast(page); await pause(500);
    note(`after adding 1 x "${nameB}": badge = "${await t(page, 'cart-quantity').innerText().catch(() => '(none)')}"`);
    await page.goto(BASE + '/checkout'); await t(page, 'proceed-1').waitFor();
    note(`cart lines: ${await t(page, 'product-title').count()} ; quantities: ${(await t(page, 'product-quantity').evaluateAll((e) => e.map((x) => x.value))).join(', ')} ; cart total ${await t(page, 'cart-total').innerText()}`);
    await dump(page, 'a7-cart-two-lines');
    const cq = t(page, 'product-quantity').first();
    for (const v of ['100', '0', '-1']) {
      await cq.fill(v); await cq.blur(); const msgs = await toast(page, 5000); await pause(4500);
      note(`cart: typed "${v}" -> field shows "${await cq.inputValue()}" ; messages: ${JSON.stringify(msgs)} ; line total ${await t(page, 'line-price').first().innerText().catch(() => '?')}`);
    }
    await dump(page, 'a7-cart-quantity-typed');
    await page.reload(); await t(page, 'proceed-1').waitFor();
    note(`after a reload the first quantity is "${await t(page, 'product-quantity').first().inputValue()}"`);
    for (let n = await page.locator('.btn-danger').count(); n > 0; n--) { await page.locator('.btn-danger').first().click(); await pause(1500); }
    await pause(1500);
    note(`cart after removing every line: text = "${(await page.locator('app-root main, app-root .container').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 260)}"`);
    note(`badge visible = ${await t(page, 'cart-quantity').isVisible().catch(() => false)} ; storage = ${JSON.stringify((await storage(page)).session)}`);
    await dump(page, 'a7-cart-emptied');
    await context.close();
  });

  // ------------------------------------------------------------------ checkout as the project account
  await run('checkout', async () => { // Q10, Q12, Q13, Q14, Q15, Q17
    const { context, page } = await newPage(browser, 'checkout');
    const name = await openFirstInStock(page, 0);
    await t(page, 'add-to-cart').click(); await toast(page);
    const before = (await storage(page)).session;
    await t(page, 'nav-cart').click(); await t(page, 'proceed-1').click();
    await t(page, 'login-submit').waitFor();
    note(`guest at step 2 sees a login form; cart before login = ${JSON.stringify(before)}`);
    await t(page, 'email').fill(process.env.USER_EMAIL); await t(page, 'password').fill(process.env.USER_PASSWORD);
    await t(page, 'login-submit').click();
    await pause(4000); await settle(page);
    note(`after the login at step 2 -> url ${new URL(page.url()).pathname} ; cart = ${JSON.stringify((await storage(page)).session)} ; badge = "${await t(page, 'cart-quantity').innerText().catch(() => '(none)')}"`);
    await dump(page, 'a7-checkout-after-login-at-step-2');
    note('visible text: ' + (await page.locator('app-root .container').last().innerText()).replace(/\s+/g, ' ').slice(0, 260));
    if (!new URL(page.url()).pathname.startsWith('/checkout')) { await page.goto(BASE + '/checkout'); await t(page, 'proceed-1').waitFor(); note(`went back to /checkout: cart line "${await t(page, 'product-title').first().innerText()}" (added: "${name}")`); await t(page, 'proceed-1').click(); }
    await t(page, 'proceed-2').click();
    await t(page, 'proceed-3').waitFor(); await settle(page);
    const fields = ['country', 'postal_code', 'house_number', 'street', 'city', 'state'];
    const read = async () => JSON.stringify(Object.fromEntries(await Promise.all(fields.map(async (f) => [f, await t(page, f).inputValue()]))));
    const me = (await api('GET', '/users/me', { token: await apiLogin(process.env.USER_EMAIL, process.env.USER_PASSWORD) })).json;
    note(`profile address (API): ${JSON.stringify(me.address)}`);
    note(`billing form when step 3 opens: ${await read()} ; Proceed disabled = ${await t(page, 'proceed-3').isDisabled()}`);
    await dump(page, 'a7-checkout-billing-prefill');
    for (const f of fields.slice(1)) {
      const old = await t(page, f).inputValue();
      await t(page, f).fill(''); await t(page, f).blur(); await pause(1200);
      note(`"${f}" emptied -> Proceed disabled = ${await t(page, 'proceed-3').isDisabled()} ; messages: ${JSON.stringify(await alerts(page))} ; form now ${await read()}`);
      await t(page, f).fill(old || 'X1'); await t(page, f).blur(); await pause(1200);
    }
    for (const f of fields.slice(1)) if (!(await t(page, f).inputValue())) await t(page, f).fill(f === 'postal_code' ? '1207' : 'Test 1');
    note(`billing form before continuing: ${await read()} ; Proceed disabled = ${await t(page, 'proceed-3').isDisabled()}`);
    await t(page, 'proceed-3').click();
    await t(page, 'payment-method').waitFor();
    note(`step 4 opens: "Check payment" button text "${(await t(page, 'finish').innerText()).trim()}" disabled = ${await t(page, 'finish').isDisabled()} (no method chosen)`);
    await t(page, 'payment-method').selectOption({ label: 'Credit Card' });
    note(`Credit Card chosen, fields empty: button disabled = ${await t(page, 'finish').isDisabled()}`);
    await dump(page, 'a7-payment-credit-card-empty');
    const card = { credit_card_number: '1111-2222-3333-4444', expiration_date: '12/2030', cvv: '123', card_holder_name: 'Test User' };
    const tryCard = async (label, values) => {
      for (const [k, v] of Object.entries({ ...card, ...values })) { await t(page, k).fill(v); await t(page, k).blur(); }
      await pause(400);
      note(`card ${label}: button disabled = ${await t(page, 'finish').isDisabled()} ; messages: ${JSON.stringify(await alerts(page))}`);
    };
    await tryCard('number 1111222233334444 (no dashes)', { credit_card_number: '1111222233334444' });
    await tryCard('number 1111-2222-3333-444 (15 digits)', { credit_card_number: '1111-2222-3333-444' });
    await tryCard('expiry 13/2030', { expiration_date: '13/2030' });
    await tryCard('expiry 01/2020 (past)', { expiration_date: '01/2020' });
    await tryCard('CVV 12', { cvv: '12' });
    await tryCard('CVV 1234', { cvv: '1234' });
    await tryCard('CVV 12345', { cvv: '12345' });
    await tryCard('holder "Test User 2"', { card_holder_name: 'Test User 2' });
    await dump(page, 'a7-payment-credit-card-invalid');
    await tryCard('valid: 1111-2222-3333-4444, 12/2030, 123, Test User', {});
    if (!(await t(page, 'finish').isDisabled())) { await t(page, 'finish').click(); await pause(2500); note(`Check payment with the valid card -> messages: ${JSON.stringify(await alerts(page))} ; button now "${(await t(page, 'finish').innerText()).trim()}"`); await dump(page, 'a7-payment-credit-card-checked'); }
    await t(page, 'payment-method').selectOption({ label: 'Cash on Delivery' });
    await pause(500);
    note(`switched to Cash on Delivery: button "${(await t(page, 'finish').innerText()).trim()}" disabled = ${await t(page, 'finish').isDisabled()}`);
    await t(page, 'finish').click();
    await t(page, 'payment-success-message').waitFor({ timeout: 10000 });
    if ((await t(page, 'finish').innerText()).trim() !== 'Confirm') note(`button text after the check: "${(await t(page, 'finish').innerText()).trim()}"`);
    const inv = page.waitForResponse((r) => r.request().method() === 'POST' && /\/invoices$/.test(new URL(r.url()).pathname), { timeout: 15000 });
    await t(page, 'finish').click();
    const ir = await inv; const ij = await ir.json().catch(() => ({}));
    orderNumber = ij.invoice_number || null;
    await pause(2500);
    note(`order placed: status ${ir.status()} invoice ${orderNumber} ; page text: "${(await page.locator('app-root .container').last().innerText()).replace(/\s+/g, ' ').slice(0, 200)}"`);
    await dump(page, 'a7-order-confirmed');
    note(`after the order: badge visible = ${await t(page, 'cart-quantity').isVisible().catch(() => false)} ; storage = ${JSON.stringify((await storage(page)).session)}`);
    await page.goto(BASE + '/checkout'); await settle(page); await pause(1500);
    note(`/checkout after the order: lines = ${await t(page, 'product-title').count()}`);

    await page.goto(BASE + '/account/invoices'); await page.locator('tbody tr').first().waitFor();
    note(`invoice list rows: ${await page.locator('tbody tr').count()} ; first row: "${(await page.locator('tbody tr').first().innerText()).replace(/\s+/g, ' ')}"`);
    await page.locator('tbody tr', { hasText: orderNumber || 'INV-' }).first().getByRole('link').click();
    await t(page, 'download-invoice').waitFor();
    const t0 = Date.now(); let enabledAfter = null;
    while (Date.now() - t0 < 60000) { if (!(await t(page, 'download-invoice').isDisabled())) { enabledAfter = Math.round((Date.now() - t0) / 1000); break; } await pause(3000); }
    note(`"Download PDF" on the new invoice: ${enabledAfter === null ? 'still disabled after 60 seconds' : `enabled after ${enabledAfter} seconds`}`);
    await dump(page, 'a7-invoice-detail-new-order');
    if (enabledAfter !== null) { const dl = page.waitForEvent('download', { timeout: 15000 }).catch(() => null); await t(page, 'download-invoice').click(); const d = await dl; note(`download: ${d ? d.suggestedFilename() : 'no download event'}`); }
    await context.close();
  });

  // ------------------------------------------------------------------ account pages
  await run('account', async () => { // Q18, Q19, Q34, IF-21 sign-out
    const { context, page } = await newPage(browser, 'account');
    await loginUi(page, process.env.USER_EMAIL, process.env.USER_PASSWORD);
    note(`after login: url ${new URL(page.url()).pathname} ; localStorage keys ${JSON.stringify((await storage(page)).local)}`);
    await page.goto(BASE + '/contact'); await t(page, 'contact-submit').waitFor();
    const send = async (label, text) => { await t(page, 'subject').selectOption({ label: 'Webmaster' }); await t(page, 'message').fill(text); await t(page, 'contact-submit').click(); await pause(2500); note(`contact, ${label}: messages ${JSON.stringify(await alerts(page))}`); };
    await send('message of 49 characters', 'x'.repeat(49));
    await send('message of 251 characters', 'x'.repeat(251));
    await dump(page, 'a7-contact-251-characters');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-a7-'));
    const filled = path.join(tmp, 'note.txt'); fs.writeFileSync(filled, 'QA check attachment');
    const empty = path.join(tmp, 'empty.txt'); fs.writeFileSync(empty, '');
    const pdf = path.join(tmp, 'file.pdf'); fs.writeFileSync(pdf, '%PDF-1.4 QA check');
    note('attachment hint on the page: ' + (await page.locator('form').innerText()).replace(/\s+/g, ' ').match(/Attachment.{0,160}/)?.[0]);
    await t(page, 'message').fill('QA check: message with a non-empty text file. Safe to ignore.');
    await t(page, 'attachment').setInputFiles(filled); await t(page, 'contact-submit').click(); await pause(2500);
    note(`contact, non-empty .txt attachment: messages ${JSON.stringify(await alerts(page))}`);
    await dump(page, 'a7-contact-attachment-not-empty');
    if (await t(page, 'attachment').count()) {
      await t(page, 'attachment').setInputFiles(pdf); await t(page, 'contact-submit').click(); await pause(2500);
      note(`contact, .pdf attachment: messages ${JSON.stringify(await alerts(page))}`);
    }
    if (await t(page, 'attachment').count()) {
      await t(page, 'attachment').setInputFiles(empty);
      await t(page, 'message').fill('QA check: message of the project account, 50+ chars.'.padEnd(50, '.'));
      note(`valid message length: ${(await t(page, 'message').inputValue()).length} characters, with an empty .txt attachment`);
      await t(page, 'contact-submit').click(); await pause(3000);
      note(`contact, valid message: messages ${JSON.stringify(await alerts(page))} ; form still shown = ${await t(page, 'contact-submit').isVisible().catch(() => false)}`);
      await dump(page, 'a7-contact-sent');
    }
    await page.goto(BASE + '/account/messages'); await settle(page, 'tbody tr, h1'); await pause(1000);
    note(`My messages: columns ${JSON.stringify(await page.locator('thead th').allInnerTexts())} ; rows ${await page.locator('tbody tr').count()} ; first row "${(await page.locator('tbody tr').first().innerText().catch(() => '')).replace(/\s+/g, ' ')}"`);
    await dump(page, 'a7-account-messages');
    if (await page.locator('tbody tr a').count()) { await page.locator('tbody tr a').first().click(); await settle(page); await pause(1000); await dump(page, 'a7-account-message-detail'); note('message detail text: ' + (await page.locator('app-root .container').last().innerText()).replace(/\s+/g, ' ').slice(0, 320)); }
    for (const url of ['/admin/dashboard', '/admin/users', '/admin/orders']) { await page.goto(BASE + url); await settle(page); await pause(800); note(`customer opens ${url} -> ends on ${new URL(page.url()).pathname}`); }
    await page.goto(BASE + '/account'); await settle(page);
    if (!(await t(page, 'nav-menu').count())) { note('the session was ended by the admin-page redirect; logging in again'); await loginUi(page, process.env.USER_EMAIL, process.env.USER_PASSWORD); }
    await t(page, 'nav-menu').click(); await t(page, 'nav-sign-out').click(); await pause(1500); await settle(page);
    note(`after Sign out: url ${new URL(page.url()).pathname} ; localStorage keys ${JSON.stringify((await storage(page)).local)} ; Sign in link visible = ${await t(page, 'nav-sign-in').isVisible().catch(() => false)}`);
    await page.goto(BASE + '/account'); await settle(page);
    note(`/account after Sign out -> ${new URL(page.url()).pathname}`);
    fs.rmSync(tmp, { recursive: true, force: true });
    await context.close();
  });

  // ------------------------------------------------------------------ registration through the form
  await run('register', async () => { // Q1, Q2 (UI), Q29
    const { context, page } = await newPage(browser, 'register');
    const email = `qa-verify-ui-${stamp}@example.com`;
    const pw = `Qa7!${crypto.randomBytes(5).toString('hex')}Zx`;
    await page.goto(BASE + '/auth/register'); await t(page, 'register-submit').waitFor();
    const fill = async (dob) => {
      await t(page, 'first-name').fill('Verify'); await t(page, 'last-name').fill('Probeui'); await t(page, 'dob').fill(dob);
      await t(page, 'country').selectOption({ index: 1 }); await t(page, 'postal_code').fill('1234AA'); await t(page, 'house_number').fill('1');
      await pause(2500);
      for (const f of ['street', 'city', 'state']) if (!(await t(page, f).inputValue())) await t(page, f).fill('Test');
      await t(page, 'phone').fill('0123456789'); await t(page, 'email').fill(email); await t(page, 'password').fill(pw);
    };
    const y = new Date().getUTCFullYear();
    await fill(`${y - 17}-01-01`);
    await t(page, 'register-submit').click(); await pause(3000);
    note(`register, 17 years old -> url ${new URL(page.url()).pathname} ; messages ${JSON.stringify(await alerts(page))}`);
    await dump(page, 'a7-register-under-18');
    await t(page, 'password').fill('Ab1!xyz'); await t(page, 'password').blur(); await pause(500);
    note(`register, password of 7 characters -> messages ${JSON.stringify(await alerts(page))}`);
    await fill('1990-01-01');
    note(`country chosen: "${await t(page, 'country').evaluate((s) => s.options[s.selectedIndex].text)}" ; address after the lookup: ${JSON.stringify(Object.fromEntries(await Promise.all(['street', 'city', 'state'].map(async (f) => [f, await t(page, f).inputValue()]))))}`);
    await t(page, 'register-submit').click();
    await page.waitForURL((u) => !u.pathname.endsWith('/auth/register'), { timeout: 15000 }).catch(() => {});
    await settle(page);
    note(`register, valid data -> url ${new URL(page.url()).pathname} ; messages ${JSON.stringify(await alerts(page))} ; localStorage keys ${JSON.stringify((await storage(page)).local)}`);
    await dump(page, 'a7-after-registration');
    const admin = await apiLogin(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    const found = await api('GET', `/users/search?q=${encodeURIComponent(email)}`, { token: admin });
    for (const u of (found.json && found.json.data) || []) if (u.email === email) note(`cleanup: delete the throwaway user -> ${(await api('DELETE', `/users/${u.id}`, { token: admin })).status}`);
    await context.close();
  });

  // ------------------------------------------------------------------ test seams
  await run('seams', async () => { // S4 / I8, storage state
    const cart = (await api('POST', '/carts')).json.id;
    const product = (await api('GET', '/products')).json.data.find((p) => p.in_stock);
    await api('POST', `/carts/${cart}`, { body: { product_id: product.id, quantity: 3 } });
    let s = await newPage(browser, 'seam-cart', { fn: ([id]) => { sessionStorage.setItem('cart_id', id); sessionStorage.setItem('cart_quantity', '3'); }, arg: [cart] });
    await s.page.goto(BASE + '/checkout'); await settle(s.page, '[data-test="proceed-1"]');
    note(`cart made through the API and placed in sessionStorage -> lines ${await t(s.page, 'product-title').count()} ; title "${await t(s.page, 'product-title').first().innerText().catch(() => '')}" ; quantity ${await t(s.page, 'product-quantity').first().inputValue().catch(() => '')} ; badge "${await t(s.page, 'cart-quantity').innerText().catch(() => '(none)')}"`);
    await dump(s.page, 'a7-seam-cart-injected');
    await s.context.close();
    await api('DELETE', `/carts/${cart}`);
    s = await newPage(browser, 'seam-stale-cart', { fn: ([id]) => { sessionStorage.setItem('cart_id', id); sessionStorage.setItem('cart_quantity', '3'); }, arg: [cart] });
    await s.page.goto(BASE + '/checkout'); await settle(s.page); await pause(2000);
    note(`deleted cart id in sessionStorage -> lines ${await t(s.page, 'product-title').count()} ; text "${(await s.page.locator('app-root .container').last().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200)}" ; messages ${JSON.stringify(await alerts(s.page))}`);
    await dump(s.page, 'a7-seam-stale-cart');
    await s.context.close();
    const token = await apiLogin(process.env.USER_EMAIL, process.env.USER_PASSWORD);
    s = await newPage(browser, 'seam-token', { fn: ([tk]) => { localStorage.setItem('auth-token', tk); }, arg: [token] });
    await s.page.goto(BASE + '/account'); await settle(s.page); await pause(1000);
    note(`token from an API login placed in localStorage -> /account ends on ${new URL(s.page.url()).pathname} ; user menu visible = ${await t(s.page, 'nav-menu').isVisible().catch(() => false)}`);
    await dump(s.page, 'a7-seam-token-injected');
    await s.context.close();
  });

  // ------------------------------------------------------------------ admin
  await run('admin', async () => { // Q20
    const { context, page } = await newPage(browser, 'admin');
    await loginUi(page, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    const name = `QA Verify UI Brand ${stamp}`; const slug = `qa-verify-ui-brand-${stamp}`;
    await page.goto(BASE + '/admin/brands/add'); await t(page, 'brand-submit').waitFor();
    await t(page, 'name').fill(name); await t(page, 'slug').fill(slug); await t(page, 'brand-submit').click(); await pause(2500);
    note(`brand add -> url ${new URL(page.url()).pathname} ; messages ${JSON.stringify(await alerts(page))}`);
    await dump(page, 'a7-admin-brand-saved');
    await t(page, 'brand-submit').click().catch(() => {}); await pause(2500);
    note(`brand add, same slug again -> messages ${JSON.stringify(await alerts(page))}`);
    await page.goto(BASE + '/admin/brands'); await page.locator('tbody tr').first().waitFor();
    await t(page, 'brand-search-query').fill(name); await t(page, 'brand-search-submit').click(); await pause(2000);
    note(`brand search "${name}" -> rows ${await page.locator('tbody tr').count()}`);
    const row = page.locator('tbody tr', { hasText: slug }).first();
    if (await row.count()) {
      await row.getByRole('link', { name: 'Edit' }).click(); await t(page, 'brand-submit').waitFor(); await pause(1000);
      await t(page, 'name').fill(`${name} edited`); await t(page, 'brand-submit').click(); await pause(2500);
      note(`brand edit -> messages ${JSON.stringify(await alerts(page))}`);
      await dump(page, 'a7-admin-brand-edited');
      await page.goto(BASE + '/admin/brands'); await page.locator('tbody tr').first().waitFor();
      const row2 = page.locator('tbody tr', { hasText: slug }).first();
      note(`brand row after the edit: "${(await row2.innerText()).replace(/\s+/g, ' ').replace(ULID, '<id>')}"`);
      page.once('dialog', (d) => { note(`dialog: "${d.message()}"`); d.accept(); });
      await row2.getByRole('button', { name: 'Delete' }).click(); await pause(2500);
      note(`brand delete -> messages ${JSON.stringify(await alerts(page))} ; row still listed = ${await page.locator('tbody tr', { hasText: slug }).count() > 0}`);
      await dump(page, 'a7-admin-brand-deleted');
    }
    const demo = page.locator('tbody tr').first();
    note(`(not executed: deleting a demo brand that has products. It would change shared data.)`);
    const left = await api('GET', `/brands/search?q=${encodeURIComponent('QA Verify UI Brand')}`);
    const admin = await apiLogin(process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
    for (const b of Array.isArray(left.json) ? left.json : []) if (b.slug === slug) note(`cleanup through the API: delete brand -> ${(await api('DELETE', `/brands/${b.id}`, { token: admin })).status}`);
    void demo;

    if (orderNumber) {
      await page.goto(BASE + '/admin/orders'); await page.locator('tbody tr').first().waitFor();
      await t(page, 'order-search-query').fill(orderNumber); await t(page, 'order-search-submit').click(); await pause(2500);
      const orow = page.locator('tbody tr', { hasText: orderNumber }).first();
      note(`order search "${orderNumber}" -> rows ${await page.locator('tbody tr').count()} ; row "${(await orow.innerText().catch(() => '')).replace(/\s+/g, ' ')}"`);
      await orow.getByRole('link').click(); await t(page, 'order-status').waitFor(); await pause(1000);
      note(`order status before: ${await t(page, 'order-status').inputValue()}`);
      await t(page, 'order-status').selectOption('SHIPPED'); await t(page, 'update-status-submit').click(); await pause(2500);
      note(`order status set to SHIPPED -> messages ${JSON.stringify(await alerts(page))}`);
      await dump(page, 'a7-admin-order-status-updated');
      await page.reload(); await t(page, 'order-status').waitFor(); await pause(1500);
      note(`order status after a reload: ${await t(page, 'order-status').inputValue()}`);
    } else note('no order number from the checkout step: order status change not run');
    await context.close();
  });

  // ------------------------------------------------------------------ token expiry in the browser
  await run('token-expiry', async () => { // Q21, Q37, D12
    const { context, page } = await newPage(browser, 'expiry');
    await loginUi(page, process.env.USER_EMAIL, process.env.USER_PASSWORD);
    await openFirstInStock(page, 0);
    await t(page, 'add-to-cart').click(); await toast(page);
    await page.goto(BASE + '/checkout'); await t(page, 'proceed-1').waitFor();
    note(`${secs()}: logged in, 1 item in the cart, page left idle on /checkout for 320 seconds (network calls made while idle are logged above)`);
    await pause(320000);
    note(`${secs()}: idle period over; continuing the checkout`);
    await t(page, 'proceed-1').click(); await pause(2500);
    note(`step 2 text: "${(await page.locator('app-root .container').last().innerText()).replace(/\s+/g, ' ').slice(0, 200)}"`);
    await dump(page, 'a7-expiry-step-2');
    if (await t(page, 'proceed-2').isVisible().catch(() => false)) {
      await t(page, 'proceed-2').click(); await t(page, 'proceed-3').waitFor(); await settle(page);
      for (const f of ['postal_code', 'house_number', 'street', 'city', 'state']) if (!(await t(page, f).inputValue())) await t(page, f).fill('Test 1');
      await t(page, 'proceed-3').click(); await t(page, 'payment-method').waitFor();
      await t(page, 'payment-method').selectOption({ label: 'Cash on Delivery' }); await t(page, 'finish').click();
      await t(page, 'payment-success-message').waitFor({ timeout: 10000 }).catch(() => {});
      await t(page, 'finish').click(); await pause(4000);
      note(`after Confirm: url ${new URL(page.url()).pathname} ; messages ${JSON.stringify(await alerts(page))} ; text "${(await page.locator('app-root .container').last().innerText()).replace(/\s+/g, ' ').slice(0, 220)}"`);
      await dump(page, 'a7-expiry-after-confirm');
      note(`cart afterwards: ${JSON.stringify((await storage(page)).session)} ; localStorage keys ${JSON.stringify((await storage(page)).local)}`);
    }
    await page.goto(BASE + '/account/invoices'); await settle(page); await pause(2000);
    note(`/account/invoices afterwards -> ${new URL(page.url()).pathname} ; rows ${await page.locator('tbody tr').count()}`);
    await context.close();
  });

  await browser.close();
  log('\n# End of run');
})().catch((e) => { log(`\nSCRIPT ERROR: ${e.stack}`); process.exitCode = 1; });
