// Captures the request and response of the order step (POST /invoices) during a UI checkout.
require('dotenv').config();
const { chromium } = require('@playwright/test');
const path = require('path');
const t = (page, id) => page.locator(`[data-test="${id}"]`);
(async () => {
  const browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
  page.on('response', async (r) => {
    const u = r.url();
    if (/\/(invoices|payment\/check|postcode-lookup|users\/refresh)/.test(u)) {
      const body = await r.text().catch(() => '');
      console.log(`${r.request().method()} ${u.replace(process.env.API_URL, '')} -> ${r.status()}`);
      if (r.request().postData()) console.log('  request: ' + r.request().postData().slice(0, 600));
      console.log('  response: ' + body.slice(0, 600));
    }
  });
  await page.goto(process.env.BASE_URL + '/auth/login');
  await t(page, 'email').fill(process.env.USER_EMAIL);
  await t(page, 'password').fill(process.env.USER_PASSWORD);
  await t(page, 'login-submit').click();
  await page.waitForURL(/account/);
  await page.goto(process.env.BASE_URL + '/');
  await t(page, 'product-name').first().waitFor();
  await page.locator('a.card').first().click();
  await t(page, 'add-to-cart').click();
  await page.locator('[role=alert]').first().waitFor();
  await t(page, 'nav-cart').click();
  await t(page, 'proceed-1').click();
  await t(page, 'proceed-2').click();
  await t(page, 'proceed-3').waitFor();
  await page.waitForLoadState('networkidle');
  console.log('billing form: ' + JSON.stringify(await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('app-checkout input, app-checkout select, form input, form select')].filter((e) => e.getAttribute('data-test')).map((e) => [e.getAttribute('data-test'), e.value])))));
  await t(page, 'proceed-3').click();
  await t(page, 'payment-method').selectOption({ label: process.argv[2] || 'Cash on Delivery' });
  await t(page, 'finish').click();
  await t(page, 'payment-success-message').waitFor();
  await t(page, 'finish').click();
  await page.waitForTimeout(4000);
  await page.screenshot({ path: path.join(__dirname, '..', 'screens', 'checkout-after-confirm.png'), fullPage: true });
  console.log('visible text after confirm: ' + (await page.locator('app-root').innerText()).replace(/\s+/g, ' ').slice(300, 900));
  await browser.close();
})();
