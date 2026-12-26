// Interactive exploration stages for ui-explore.js: guestflows, customer, admin.
// Every step is isolated so one unexpected screen does not stop the stage.
const { dump, visit, loginUi, settle, step, log, t, BASE } = require('./ui-explore.js');


// The UI loads the product list with the HTTP QUERY method (JSON body), not GET with a query string.
const isProductQuery = (r) => r.request().method() === 'QUERY' && /\/products$/.test(new URL(r.url()).pathname);
const describe = (r) => `${r.request().method()} ${new URL(r.url()).pathname} body=${(r.request().postData() || '').replace(/[0-9A-HJKMNP-TV-Z]{26}/gi, '<id>')}`;

module.exports = {
  async catalog(page) {
    await step('sort', async () => {
      await page.goto(BASE + '/');
      await t(page, 'product-name').first().waitFor();
      for (const opt of ['Name (A - Z)', 'Name (Z - A)', 'Price (Low - High)', 'Price (High - Low)', 'CO₂ Rating (A - E)']) {
        const wait = page.waitForResponse(isProductQuery);
        await t(page, 'sort').selectOption({ label: opt });
        const r = await wait; await settle(page);
        log(`sort "${opt}" -> ${describe(r)}`);
        log('   names: ' + (await t(page, 'product-name').allInnerTexts()).slice(0, 4).join(' | ') + ' ; prices: ' + (await t(page, 'product-price').allInnerTexts()).slice(0, 4).join(' '));
      }
      await dump(page, 'sort-co2-rating');
    });
    await step('filter', async () => {
      await page.goto(BASE + '/');
      await t(page, 'product-name').first().waitFor();
      let wait = page.waitForResponse(isProductQuery);
      await page.getByLabel('Hammer', { exact: true }).check();
      let r = await wait; await settle(page);
      log(`filter category Hammer -> ${describe(r)} ; total=${(await r.json()).total}`);
      log('   names: ' + (await t(page, 'product-name').allInnerTexts()).join(' | '));
      wait = page.waitForResponse(isProductQuery);
      await page.getByLabel('ForgeFlex Tools').check();
      r = await wait; await settle(page);
      log(`filter + brand ForgeFlex Tools -> ${describe(r)} ; total=${(await r.json()).total}`);
      await dump(page, 'filter-category-and-brand');
      await page.goto(BASE + '/');
      await t(page, 'product-name').first().waitFor();
      wait = page.waitForResponse(isProductQuery);
      await t(page, 'eco-friendly-filter').check();
      r = await wait; await settle(page);
      log(`eco-friendly filter -> ${describe(r)} ; total=${(await r.json()).total}`);
      await dump(page, 'filter-eco-friendly');
    });
    await step('paging', async () => {
      await page.goto(BASE + '/');
      const firstLoad = page.waitForResponse(isProductQuery);
      await page.reload();
      const r0 = await firstLoad;
      const j0 = await r0.json();
      log(`initial load -> ${describe(r0)} ; total=${j0.total} per_page=${j0.per_page} last_page=${j0.last_page}`);
      await t(page, 'product-name').first().waitFor();
      const first = await t(page, 'product-name').first().innerText();
      const wait = page.waitForResponse(isProductQuery);
      await t(page, 'pagination-next').click();
      const r = await wait; await settle(page);
      log(`pagination next -> ${describe(r)}; first product was "${first}", now "${await t(page, 'product-name').first().innerText()}"`);
      await dump(page, 'catalog-page-2');
      log('prev button disabled on page 1? checked on page 2: prev class = ' + await t(page, 'pagination-prev').evaluate((e) => (e.closest('li') || e).className));
    });
    await step('price range', async () => {
      await page.goto(BASE + '/');
      await t(page, 'product-name').first().waitFor();
      const slider = page.locator('.ngx-slider-pointer-max, [role=slider]').last();
      log('slider attributes: ' + JSON.stringify(await page.locator('[role=slider]').evaluateAll((els) => els.map((e) => ({ now: e.getAttribute('aria-valuenow'), min: e.getAttribute('aria-valuemin'), max: e.getAttribute('aria-valuemax'), label: e.getAttribute('aria-label') })))));
      const wait = page.waitForResponse(isProductQuery);
      await slider.focus();
      for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
      const r = await wait; await settle(page);
      log(`price slider max +5 -> ${describe(r)} ; total=${(await r.json()).total}`);
    });
    await step('compare', async () => {
      await page.goto(BASE + '/');
      await t(page, 'product-name').first().waitFor();
      await t(page, 'compare-btn').nth(0).click();
      await t(page, 'compare-btn').nth(1).click();
      await page.waitForTimeout(800);
      await dump(page, 'compare-two-selected');
    });
    await step('rental product', async () => {
      await page.goto(BASE + '/rentals');
      await page.locator('a.card, a[data-test^="product-"]').first().click();
      await dump(page, 'rental-product-detail', { waitFor: '[data-test="product-name"]' });
    });
  },

  async guestflows(page) {
    // ---- Product details ----
    await step('product detail', async () => {
      await page.goto(BASE + '/');
      await t(page, 'product-name').first().waitFor();
      await page.locator('a.card').first().click();
      await dump(page, 'product-detail', { waitFor: '[data-test="add-to-cart"]' });
      await t(page, 'increase-quantity').click();
      await t(page, 'increase-quantity').click();
      await t(page, 'decrease-quantity').click();
      log('quantity after + + - : ' + await t(page, 'quantity').inputValue());
      await t(page, 'add-to-cart').click();
      await page.locator('[role=alert]').first().waitFor({ timeout: 8000 });
      await dump(page, 'product-added-to-cart-toast');
      await t(page, 'add-to-favorites').click();
      await page.waitForTimeout(1500);
      await dump(page, 'product-favorite-as-guest');
    });
    await step('out-of-stock product', async () => {
      await page.goto(BASE + '/');
      await t(page, 'out-of-stock').first().waitFor();
      await page.locator('a.card', { has: page.locator('[data-test="out-of-stock"]') }).first().click();
      await dump(page, 'product-out-of-stock', { waitFor: '[data-test="product-name"]' });
    });
    // ---- Cart and checkout as guest ----
    await step('cart as guest', async () => {
      await t(page, 'nav-cart').click();
      await dump(page, 'cart-step1-guest', { waitFor: '[data-test="proceed-1"]' });
      const qty = t(page, 'product-quantity').first();
      await qty.fill('3'); await qty.blur();
      await page.locator('[role=alert]').first().waitFor({ timeout: 8000 }).catch(() => {});
      await dump(page, 'cart-quantity-updated');
      await t(page, 'proceed-1').click();
      await dump(page, 'checkout-step2-guest-sign-in', { waitFor: '[data-test="login-submit"], [data-test="proceed-2"]' });
    });
    await step('remove from cart', async () => {
      await page.goto(BASE + '/checkout');
      await t(page, 'proceed-1').waitFor();
      await page.locator('a.btn-danger, .btn-danger').first().click();
      await page.waitForTimeout(1500);
      await dump(page, 'cart-after-remove');
    });
    // ---- Catalog: search, sort, filter, paging ----
    await step('search', async () => {
      await page.goto(BASE + '/');
      await t(page, 'product-name').first().waitFor();
      await t(page, 'search-query').fill('hammer');
      await t(page, 'search-submit').click();
      await dump(page, 'search-hammer', { waitFor: '[data-test="search-caption"], [data-test="search_completed"]' });
      log('search result names: ' + (await t(page, 'product-name').allInnerTexts()).join(' | '));
      await t(page, 'search-query').fill('zzzznotfound');
      await t(page, 'search-submit').click();
      await dump(page, 'search-no-results', { waitFor: '[data-test="no-results"]' });
      await t(page, 'search-reset').click();
      await settle(page, '[data-test="product-name"]');
      log('after reset, products on page: ' + await t(page, 'product-name').count());
    });
    // ---- Login: validation and wrong credentials (unknown user only, so no real account can lock) ----
    await step('login errors', async () => {
      await page.goto(BASE + '/auth/login');
      await t(page, 'login-submit').click();
      await dump(page, 'login-empty-submit', { waitFor: '[data-test="email-error"]' });
      await t(page, 'email').fill('not-an-email');
      await t(page, 'password').fill('x');
      await t(page, 'login-submit').click();
      await dump(page, 'login-invalid-email-format');
      await t(page, 'email').fill('nobody-qa-explore@example.com');
      await t(page, 'password').fill('Wrong#Pass1');
      await t(page, 'login-submit').click();
      await dump(page, 'login-wrong-credentials', { waitFor: '[data-test="login-error"]' });
    });
    await step('register errors', async () => {
      await page.goto(BASE + '/auth/register');
      await t(page, 'register-submit').click();
      await dump(page, 'register-empty-submit', { waitFor: '[data-test="first-name-error"]' });
      await t(page, 'password').fill('abc');
      await dump(page, 'register-weak-password');
      await t(page, 'password').fill('Zq7!vK2#pLm9');
      await dump(page, 'register-strong-password');
    });
    await step('forgot password', async () => {
      await page.goto(BASE + '/auth/forgot-password');
      await t(page, 'forgot-password-submit').click();
      await dump(page, 'forgot-password-empty', { waitFor: '[data-test="email-error"]' });
      await t(page, 'email').fill('nobody-qa-explore@example.com');
      await t(page, 'forgot-password-submit').click();
      await page.waitForTimeout(2500);
      await dump(page, 'forgot-password-unknown-email');
    });
    await step('contact validation', async () => {
      await page.goto(BASE + '/contact');
      await t(page, 'contact-submit').click();
      await dump(page, 'contact-empty-submit', { waitFor: '[data-test$="-error"]' });
      await t(page, 'first-name').fill('Probe');
      await t(page, 'last-name').fill('Tester');
      await t(page, 'email').fill('probe@example.com');
      await t(page, 'subject').selectOption({ label: 'Webmaster' });
      await t(page, 'message').fill('Too short');
      await t(page, 'contact-submit').click();
      await dump(page, 'contact-message-too-short');
    });
    await step('navigation and language', async () => {
      await page.goto(BASE + '/');
      await t(page, 'nav-categories').click();
      await dump(page, 'nav-categories-open', { chrome: true });
      await t(page, 'language-select').click();
      await dump(page, 'language-menu-open', { chrome: true });
      await t(page, 'lang-de').click().catch(async () => { await page.getByRole('link', { name: 'DE' }).click(); });
      await page.waitForTimeout(1000);
      log('nav labels in DE: ' + (await page.locator('[data-test^="nav-"]').allInnerTexts()).join(' | '));
      await page.screenshot({ path: require('path').join(__dirname, '..', 'screens', 'home-german.png') });
    });
  },

  async customer(page) {
    await step('login', async () => {
      await loginUi(page, process.env.USER_EMAIL, process.env.USER_PASSWORD);
      await dump(page, 'account-home', { waitFor: '[data-test="nav-menu"]', chrome: true });
      await t(page, 'nav-menu').click();
      await dump(page, 'account-nav-menu-open', { chrome: true });
    });
    await visit(page, '/account/profile', 'account-profile', { waitFor: '[data-test="update-profile-submit"]' });
    await step('profile validation', async () => {
      await t(page, 'change-password-submit').click();
      await dump(page, 'profile-change-password-empty');
    });
    await visit(page, '/account/favorites', 'account-favorites-empty');
    await visit(page, '/account/invoices', 'account-invoices');
    await visit(page, '/account/messages', 'account-messages');
    await visit(page, '/admin/dashboard', 'admin-as-customer-redirect');
    await step('favorite', async () => {
      await page.goto(BASE + '/');
      await t(page, 'product-name').first().waitFor();
      await page.locator('a.card').nth(1).click();
      await t(page, 'add-to-favorites').click();
      await page.locator('[role=alert]').first().waitFor({ timeout: 8000 });
      await dump(page, 'product-added-to-favorites');
      await visit(page, '/account/favorites', 'account-favorites-one', { waitFor: '[data-test^="favorite-"], [data-test="product-name"]' });
      await t(page, 'delete').first().click();
      await page.waitForTimeout(1500);
      await dump(page, 'account-favorites-after-delete');
    });
    await step('checkout', async () => {
      await page.goto(BASE + '/');
      await t(page, 'product-name').first().waitFor();
      await page.locator('a.card').first().click();
      await t(page, 'add-to-cart').click();
      await page.locator('[role=alert]').first().waitFor({ timeout: 8000 });
      await t(page, 'nav-cart').click();
      await dump(page, 'checkout-step1-cart', { waitFor: '[data-test="proceed-1"]' });
      await t(page, 'proceed-1').click();
      await dump(page, 'checkout-step2-signed-in', { waitFor: '[data-test="proceed-2"]' });
      await t(page, 'proceed-2').click();
      await dump(page, 'checkout-step3-billing', { waitFor: '[data-test="proceed-3"]' });
      await t(page, 'state').fill('');
      await t(page, 'state').blur();
      await dump(page, 'checkout-step3-billing-state-empty');
      await t(page, 'state').fill('Dhaka');
      await t(page, 'proceed-3').click();
      await dump(page, 'checkout-step4-payment', { waitFor: '[data-test="payment-method"]' });
      for (const m of ['Bank Transfer', 'Credit Card', 'Buy Now Pay Later', 'Gift Card', 'Cash on Delivery']) {
        await t(page, 'payment-method').selectOption({ label: m });
        await page.waitForTimeout(400);
        await dump(page, 'checkout-payment-' + m.toLowerCase().replace(/ /g, '-'));
      }
      await t(page, 'finish').click();
      await dump(page, 'checkout-payment-success', { waitFor: '[data-test="payment-success-message"]' });
      await t(page, 'finish').click();
      await dump(page, 'checkout-order-confirmation', { waitFor: '#order-confirmation' });
    });
    await step('invoices after order', async () => {
      await visit(page, '/account/invoices', 'account-invoices-one', { waitFor: 'tbody tr' });
      await page.locator('tbody tr a').first().click();
      await dump(page, 'account-invoice-detail', { waitFor: '[data-test="invoice-number"]' });
    });
    await step('logout', async () => {
      await t(page, 'nav-menu').click();
      await t(page, 'nav-sign-out').click();
      await dump(page, 'after-sign-out', { waitFor: '[data-test="login-submit"], [data-test="nav-sign-in"]', chrome: true });
    });
  },

  async invoices(page) {
    await step('login', () => loginUi(page, process.env.USER_EMAIL, process.env.USER_PASSWORD));
    await step('invoice list and detail', async () => {
      await visit(page, '/account/invoices', 'account-invoices-one', { waitFor: 'tbody tr' });
      await page.locator('tbody tr a').first().click();
      await dump(page, 'account-invoice-detail', { waitFor: '[data-test="invoice-number"]' });
    });
    await step('contact form signed in', () => visit(page, '/contact', 'contact-signed-in', { waitFor: '[data-test="contact-submit"]' }));
    await step('profile update no change', async () => {
      await page.goto(BASE + '/account/profile');
      await t(page, 'update-profile-submit').waitFor();
      await page.waitForLoadState('networkidle');
      await t(page, 'update-profile-submit').click();
      await page.locator('[role=alert], .alert').first().waitFor({ timeout: 8000 });
      await dump(page, 'profile-updated');
    });
  },

  async profile(page) {
    await step('login', () => loginUi(page, process.env.USER_EMAIL, process.env.USER_PASSWORD));
    await visit(page, '/account', 'account-home', { waitFor: '[data-test="nav-menu"]' });
    await visit(page, '/account/profile', 'account-profile', { waitFor: '[data-test="update-profile-submit"]' });
    await step('change password empty', async () => {
      await t(page, 'change-password-submit').click();
      await page.waitForTimeout(1200);
      await dump(page, 'profile-change-password-empty');
    });
    await step('change password mismatch', async () => {
      await t(page, 'current-password').fill('Not#MyPassword1');
      await t(page, 'new-password').fill('Zq7!vK2#pLm9');
      await t(page, 'new-password-confirm').fill('Different#123');
      await page.waitForTimeout(800);
      await dump(page, 'profile-change-password-mismatch');
    });
    await step('profile update no change', async () => {
      await page.goto(BASE + '/account/profile');
      await t(page, 'update-profile-submit').waitFor();
      await page.waitForLoadState('networkidle');
      await t(page, 'update-profile-submit').click();
      await page.locator('[role=alert], .alert').first().waitFor({ timeout: 8000 });
      await dump(page, 'profile-updated');
    });
  },

  async adminusers(page) {
    await step('login', () => loginUi(page, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD));
    await step('users', () => visit(page, '/admin/users', 'admin-users', { waitFor: 'tbody tr' }));
    await step('user add form', () => visit(page, '/admin/users/add', 'admin-user-add', { waitFor: 'form' }));
    await step('order detail', async () => {
      await page.goto(BASE + '/admin/orders');
      await page.locator('tbody tr a').first().click();
      await dump(page, 'admin-order-detail', { waitFor: 'form, h1' });
    });
  },

  async admin(page) {
    await step('login', async () => {
      await loginUi(page, process.env.ADMIN_EMAIL, process.env.ADMIN_PASSWORD);
      await dump(page, 'admin-dashboard', { waitFor: '[data-test="nav-menu"]', chrome: true });
      await t(page, 'nav-menu').click();
      await dump(page, 'admin-nav-menu-open', { chrome: true });
    });
    // Read-only: list pages and the empty "add" forms. Nothing is saved, edited or deleted.
    for (const [url, name, wait] of [
      ['/admin/brands', 'admin-brands', 'tbody tr'], ['/admin/brands/add', 'admin-brand-add', 'form'],
      ['/admin/categories', 'admin-categories', 'tbody tr'], ['/admin/categories/add', 'admin-category-add', 'form'],
      ['/admin/products', 'admin-products', 'tbody tr'], ['/admin/products/add', 'admin-product-add', 'form'],
      ['/admin/orders', 'admin-orders', 'tbody tr'], ['/admin/users', 'admin-users', 'tbody tr'],
      ['/admin/messages', 'admin-messages', 'table'], ['/admin/settings', 'admin-settings', 'form, h1'],
      ['/admin/reports/statistics', 'admin-report-statistics', 'h1, canvas'],
      ['/admin/reports/average-sales-per-month', 'admin-report-sales-per-month', 'h1, canvas'],
    ]) await step(name, () => visit(page, url, name, { waitFor: wait }));
    await step('brand add validation', async () => {
      await page.goto(BASE + '/admin/brands/add');
      await t(page, 'brand-submit').click();
      await dump(page, 'admin-brand-add-empty-submit');
    });
    await step('account page as admin', () => visit(page, '/account', 'account-as-admin'));
  },
};
