// Exploration of the live Toolshop UI (task A2, step 1).
// Usage: node docs/evidence/tools/ui-explore.js <guest|guestflows|customer|admin>
// Writes screenshots to docs/evidence/screens/ and a text dump to docs/evidence/ui-dump-<stage>.txt
// Reads credentials from .env. Never prints a password.
require('dotenv').config();
const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE_URL;
const EVIDENCE = path.join(__dirname, '..');
const SHOTS = path.join(EVIDENCE, 'screens');
fs.mkdirSync(SHOTS, { recursive: true });
const stage = process.argv[2] || 'guest';
const lines = [];
// Personal and secret values never reach the evidence files.
const redact = (s) => { let o = String(s); for (const v of [process.env.USER_EMAIL, process.env.USER_PASSWORD, process.env.ADMIN_PASSWORD]) if (v) o = o.split(v).join(v === process.env.USER_EMAIL ? '<USER_EMAIL>' : '***'); return o.replace(/totp-secret="[^"]*"/g, 'totp-secret="<redacted>"'); };
const log = (s = '') => { const r = redact(s); lines.push(r); console.log(r); };
const t = (page, id) => page.locator(`[data-test="${id}"]`);

async function settle(page, waitFor) {
  await page.waitForLoadState('domcontentloaded');
  if (waitFor) await page.locator(waitFor).first().waitFor({ state: 'visible', timeout: 15000 }).catch(() => log(`   (did not appear: ${waitFor})`));
  await page.waitForLoadState('networkidle', { timeout: 10000 }).catch(() => {});
}

// Describe what a user can see and do in the content area (header, footer and widgets are skipped).
async function dump(page, name, { waitFor, chrome = false } = {}) {
  await settle(page, waitFor);
  await page.evaluate((email) => { for (const i of document.querySelectorAll('input')) if (email && i.value === email) i.setAttribute('data-qa-mask', '1'); }, process.env.USER_EMAIL || '');
  // Other people's names and emails in the admin user list are masked too.
  if (page.url().includes('/admin/users')) await page.evaluate(() => { for (const td of document.querySelectorAll('tbody td:nth-child(2), tbody td:nth-child(3)')) td.setAttribute('data-qa-mask', '1'); });
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true, mask: [page.locator('[data-qa-mask], [data-test="totp-secret"], [data-test="totp-qr-code"], qrcode, app-profile canvas, app-profile img')] });
  const info = await page.evaluate((includeChrome) => {
    const vis = (el) => { const r = el.getBoundingClientRect(); const st = getComputedStyle(el); return r.width > 0 && r.height > 0 && st.visibility !== 'hidden' && st.display !== 'none'; };
    const txt = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    const inChrome = (el) => !!el.closest('app-header, app-footer, header, footer, nav.navbar, [data-test="notification-bar"], [data-test="course-promo"], app-chat, app-live-activity, .chat-widget') || /^(chat-toggle|live-activity-toggle|footer-)/.test(el.getAttribute('data-test') || '');
    const keep = (el) => vis(el) && (includeChrome || !inChrome(el));
    const labelOf = (el) => { if (el.id) { const l = document.querySelector(`label[for="${el.id}"]`); if (l) return txt(l); } const p = el.closest('label'); return p ? txt(p) : (el.getAttribute('aria-label') || el.getAttribute('placeholder') || ''); };
    const norm = (s) => (s || '').replace(/[0-9A-HJKMNP-TV-Z]{26}/gi, '<id>');
    const root = document.body;
    return {
      title: document.title,
      headings: [...root.querySelectorAll('h1,h2,h3,h4,h5')].filter(keep).map((h) => `${h.tagName}: ${txt(h)}`).slice(0, 14),
      fields: [...root.querySelectorAll('input,select,textarea')].filter(keep).map((f) => ({ test: norm(f.getAttribute('data-test')), tag: f.tagName.toLowerCase(), type: f.getAttribute('type'), label: labelOf(f), value: f.type === 'password' ? '' : (f.value || '').slice(0, 40), required: f.required || f.getAttribute('aria-required') === 'true', maxlength: f.getAttribute('maxlength'), min: f.getAttribute('min'), max: f.getAttribute('max'), disabled: f.disabled, options: f.tagName === 'SELECT' ? [...f.options].map((o) => o.text.trim()).slice(0, 10) : undefined })),
      buttons: [...root.querySelectorAll('button,[role=button],input[type=submit]')].filter(keep).map((b) => ({ test: norm(b.getAttribute('data-test')), text: txt(b) || b.value || b.getAttribute('aria-label') || b.getAttribute('title'), disabled: b.disabled })),
      links: [...root.querySelectorAll('a[data-test]')].filter(keep).map((a) => ({ test: norm(a.getAttribute('data-test')), text: txt(a), href: norm(a.getAttribute('href')) })),
      messages: [...root.querySelectorAll('.alert,[role=alert],.help-block,.invalid-feedback,.toast-body,[data-test$="-error"],[data-test$="-message"]')].filter(vis).map((a) => ({ test: a.getAttribute('data-test'), text: txt(a) })),
      other: [...root.querySelectorAll('[data-test]')].filter(keep).filter((e) => !['INPUT', 'SELECT', 'TEXTAREA', 'BUTTON', 'A'].includes(e.tagName)).map((e) => ({ test: norm(e.getAttribute('data-test')), text: e.children.length > 3 ? '' : txt(e).slice(0, 70) })),
      tables: [...root.querySelectorAll('table')].filter(keep).map((tb) => ({ head: [...tb.querySelectorAll('thead th')].map(txt), rows: tb.querySelectorAll('tbody tr').length, first: txt(tb.querySelector('tbody tr') || tb).slice(0, 160) })),
    };
  }, chrome);
  const uniq = (arr, key) => { const seen = new Map(); for (const x of arr) { const k = key(x); seen.set(k, (seen.get(k) || 0) + 1); } return [...seen.entries()].map(([k, n]) => (n > 1 ? `${k} (x${n})` : k)); };
  log(`\n## ${name}`);
  log(`url: ${page.url().replace(/[0-9A-HJKMNP-TV-Z]{26}/gi, '<id>')}`);
  log(`title: ${info.title}`);
  if (info.headings.length) log('headings: ' + info.headings.join(' | '));
  for (const s of uniq(info.fields, (f) => `field: [${f.test}] <${f.tag}${f.type ? ' type=' + f.type : ''}> label="${f.label}"${f.value ? ' value="' + f.value + '"' : ''}${f.required ? ' required' : ''}${f.disabled ? ' disabled' : ''}${f.maxlength ? ' maxlength=' + f.maxlength : ''}${f.min ? ' min=' + f.min : ''}${f.max ? ' max=' + f.max : ''}${f.options ? ' options=' + JSON.stringify(f.options) : ''}`)) log(s);
  for (const s of uniq(info.buttons, (b) => `button: [${b.test}] "${b.text}"${b.disabled ? ' (disabled)' : ''}`)) log(s);
  for (const s of uniq(info.links, (a) => `link: [${a.test}] "${a.text.slice(0, 60)}" -> ${a.href}`).slice(0, 14)) log(s);
  for (const m of info.messages) log(`message: [${m.test}] "${m.text}"`);
  for (const tb of info.tables) log(`table: columns=${JSON.stringify(tb.head)} rows=${tb.rows} first="${tb.first}"`);
  const other = uniq(info.other, (o) => (o.text ? `${o.test}="${o.text}"` : o.test)).slice(0, 30);
  if (other.length) log('other data-test: ' + other.join(' ; '));
  return info;
}

const visit = async (page, url, name, opts) => { await page.goto(BASE + url); return dump(page, name, opts); };
// Run one exploration step; a failing step is logged and the stage continues.
const step = async (name, fn) => { try { await fn(); } catch (e) { log(`\n!! step "${name}" failed: ${e.message.split('\n')[0]}`); } };

async function loginUi(page, email, password) {
  await page.goto(BASE + '/auth/login');
  await t(page, 'email').fill(email);
  await t(page, 'password').fill(password);
  await t(page, 'login-submit').click();
  await page.waitForURL((u) => !u.pathname.endsWith('/auth/login'), { timeout: 20000 });
  await settle(page);
}

const stages = {
  async guest(page) {
    await visit(page, '/', 'home-guest', { waitFor: '[data-test="product-name"]', chrome: true });
    await visit(page, '/category/hand-tools', 'category-hand-tools', { waitFor: '[data-test="product-name"]' });
    await visit(page, '/rentals', 'rentals', { waitFor: 'h5' });
    await visit(page, '/contact', 'contact', { waitFor: '[data-test="contact-submit"]' });
    await visit(page, '/auth/login', 'login', { waitFor: '[data-test="login-submit"]' });
    await visit(page, '/auth/register', 'register', { waitFor: '[data-test="register-submit"]' });
    await visit(page, '/auth/forgot-password', 'forgot-password', { waitFor: '[data-test="forgot-password-submit"]' });
    await visit(page, '/checkout', 'checkout-empty-cart');
    await visit(page, '/account', 'account-as-guest-redirect', { waitFor: '[data-test="login-submit"]' });
    await visit(page, '/admin/dashboard', 'admin-as-guest-redirect', { waitFor: '[data-test="login-submit"]' });
    await visit(page, '/privacy', 'privacy', { waitFor: 'h1' });
    await visit(page, '/this-page-does-not-exist', 'unknown-route');
  },
};

module.exports = { stages, dump, visit, loginUi, settle, step, log, t, BASE };

if (require.main === module) {
  (async () => {
    const browser = await chromium.launch({ channel: 'chromium' });
    const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, locale: 'en-US' });
    const page = await context.newPage();
    const consoleErrors = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().split('\n')[0].slice(0, 160)); });
    const apiCalls = [];
    page.on('response', (r) => { const u = r.url(); if (u.startsWith(process.env.API_URL)) apiCalls.push(`${r.request().method()} ${u.replace(process.env.API_URL, '').replace(/[0-9A-HJKMNP-TV-Z]{26}/gi, '<id>').slice(0, 90)} -> ${r.status()}`); });
    try {
      if (!stages[stage]) Object.assign(stages, require('./ui-explore-flows.js'));
      if (!stages[stage]) throw new Error(`unknown stage ${stage}`);
      await stages[stage](page, context);
    } catch (e) {
      log(`\n!! stage ${stage} stopped: ${e.message.split('\n')[0]}`);
      await page.screenshot({ path: path.join(SHOTS, `_error-${stage}.png`) }).catch(() => {});
    }
    log(`\n## API calls made by the UI during this stage (distinct)`);
    for (const c of [...new Set(apiCalls)]) log(c);
    if (consoleErrors.length) { log(`\n## Browser console errors (${consoleErrors.length}, distinct shown)`); for (const c of [...new Set(consoleErrors)].slice(0, 12)) log(c); }
    fs.writeFileSync(path.join(EVIDENCE, `ui-dump-${stage}.txt`), lines.join('\n') + '\n');
    await browser.close();
  })();
}
