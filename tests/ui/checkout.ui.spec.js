// UI tests, area CHK: the 4 steps of the checkout and the journey from login to the invoice.
const { test, expect, env, placeCart } = require('../../src/fixtures/test');
const data = require('../../src/fixtures/data');
const { CheckoutPage } = require('../../src/pages/checkout.page');
const { HomePage } = require('../../src/pages/home.page');
const { ProductPage } = require('../../src/pages/product.page');
const { LoginPage } = require('../../src/pages/login.page');
const { AccountPage } = require('../../src/pages/account.page');
const { Header } = require('../../src/pages/header');

const money = (n) => `$${(Math.round(n * 100) / 100).toFixed(2)}`;
const METHODS = ['Bank Transfer', 'Cash on Delivery', 'Credit Card', 'Buy Now Pay Later', 'Gift Card'];
const loggedIn = (first, last) => `Hello ${first} ${last}, you are already logged in. You can proceed to checkout.`;

/** Opens the cart page with a cart of 1 item made through the API. */
async function openCart(page, api) {
  const [product] = await api.productsForOrder();
  await placeCart(page, await api.createCart([{ product, quantity: 1 }]), 1);
  const checkout = new CheckoutPage(page);
  await checkout.goto();
  await expect(checkout.titles).toHaveCount(1);
  return checkout;
}

test('TC-CHK-001 FR-CHK-01 a guest sees the login form at step 2 @P1', async ({ page, api }) => {
  const checkout = await openCart(page, api);
  await checkout.proceed1.click();
  await expect(checkout.loginEmail).toBeVisible();
  await expect(checkout.loginPassword).toBeVisible();
  await expect(checkout.loginSubmit).toBeVisible();
  await expect(checkout.proceed2).toHaveCount(0);
});

test('TC-CHK-003 FR-CHK-02 a signed-in customer passes step 2 without logging in again @P1', async ({ userPage, api }) => {
  const checkout = await openCart(userPage, api);
  await checkout.proceed1.click();
  await expect(userPage.getByText(loggedIn(env.user.firstName, env.user.lastName), { exact: true })).toBeVisible();
  await expect(checkout.proceed2).toBeEnabled();
  await expect(checkout.loginSubmit).toHaveCount(0);
});

test('TC-CHK-008 FR-CHK-03 the billing address needs the field State @P1 @negative', async ({ userPage, api }) => {
  const checkout = await openCart(userPage, api);
  await checkout.toAddress();
  await expect(checkout.proceed3).toBeDisabled(); // empty address
  await checkout.fillBilling(data.lookup);
  await expect(checkout.state).not.toHaveValue('');
  await expect(checkout.proceed3).toBeEnabled(); // positive control: the complete address is accepted
  await checkout.state.fill('');
  await expect(checkout.proceed3).toBeDisabled();
  await expect(checkout.state).toHaveValue(''); // the button is judged with State still empty, not refilled by a late lookup answer
  await expect(checkout.proceed3).toBeDisabled();
});

test('TC-CHK-012 FR-CHK-05 the payment step offers 5 methods @P1', async ({ userPage, api }) => {
  const checkout = await openCart(userPage, api);
  await checkout.toPayment(data.lookup);
  await expect(checkout.paymentMethod.getByRole('option')).toHaveText(['Choose your payment method', ...METHODS]);
  await expect(checkout.finish).toBeDisabled();
});

test('TC-CHK-023 FR-CHK-08 a valid payment is confirmed @P1', async ({ userPage, api }) => {
  const checkout = await openCart(userPage, api);
  await checkout.toPayment(data.lookup);
  await expect(checkout.finish).toHaveText('Check payment');
  await checkout.paymentMethod.selectOption({ label: 'Cash on Delivery' });
  await checkout.finish.click();
  await expect(checkout.paymentSuccess).toHaveText('Payment was successful');
  await expect(checkout.finish).toHaveText('Confirm');
});

// Leaves 1 order of the project account in the demo: Chromium only (test plan 6.1).
test('TC-CHK-025 FR-CHK-09 FR-CHK-11 NFR-14 confirming places the order and empties the cart @P1 @chromium-only', async ({ userPage, api }) => {
  const checkout = await openCart(userPage, api);
  await checkout.toPayment(data.lookup);
  await checkout.paymentMethod.selectOption({ label: 'Cash on Delivery' });
  await checkout.finish.click();
  await expect(checkout.finish).toHaveText('Confirm');
  const order = userPage.waitForResponse((r) => r.url().endsWith('/invoices') && r.request().method() === 'POST');
  await checkout.finish.click();
  expect((await order).status()).toBe(201);
  await expect(checkout.orderConfirmation).toBeVisible({ timeout: 3000 });
  // the app empties the cart by itself after the message; the test waits for that before it leaves the page
  await expect(new Header(userPage).cartQuantity).toHaveCount(0);
  await expect.poll(() => userPage.evaluate(() => sessionStorage.getItem('cart_id'))).toBeNull();
  await checkout.goto();
  await expect(new Header(userPage).home).toBeVisible(); // the page has loaded
  await expect(checkout.titles).toHaveCount(0);
  await expect(checkout.proceed1).toHaveCount(0);
  await expect(new Header(userPage).cartQuantity).toHaveCount(0);
});

// The journey runs on the 3 engines and leaves 1 order and 1 user per engine (a user with an order cannot be deleted).
test('TC-CHK-027 FR-CHK-09 FR-CHK-10 FR-ACC-07 FR-AUTH-08 FR-CAT-03 FR-PROD-01 FR-CART-01 FR-CART-03 NFR-03 NFR-10 the journey from login to the invoice @P1 @journey', async ({ page, api, customers }) => {
  const customer = await customers.create();
  const [product] = await api.productsForOrder();
  const insecure = [];
  page.on('request', (r) => { if (r.url().startsWith('http://')) insecure.push(r.url()); });
  const header = new Header(page);

  await test.step('1 log in through the form', async () => {
    const login = new LoginPage(page);
    await login.goto();
    await login.login(customer.email, customer.password);
    await expect(page).toHaveURL(/\/account$/);
    await expect(page.getByTestId('page-title')).toHaveText('My account');
  });

  await test.step('2 search the product and open it', async () => {
    const home = new HomePage(page);
    await home.goto();
    await expect(home.cards).toHaveCount(9);
    await home.search(product.name);
    await expect(page.getByTestId('search-caption')).toHaveText(`Searched for: ${product.name}`);
    await home.card(product.id).click();
    const details = new ProductPage(page);
    await expect(details.name).toHaveText(product.name);
    await expect(details.price).toHaveText(product.price.toFixed(2));
  });

  await test.step('3 add 2 items to the cart', async () => {
    const details = new ProductPage(page);
    await details.quantity.fill('2');
    await details.addToCart.click();
    await expect(page.getByText('Product added to shopping cart.', { exact: true })).toBeVisible();
    await expect(header.cartQuantity).toHaveText('2');
  });

  const checkout = new CheckoutPage(page);
  const total = money(2 * product.price);
  await test.step('4 the cart total is 2 x the price', async () => {
    await header.cartLink.click();
    await expect(checkout.line(product.name).quantity).toHaveValue('2');
    await expect(checkout.cartTotal).toHaveText(total);
  });

  await test.step('5 steps 2 and 3 with the lookup address', async () => {
    await checkout.proceed1.click();
    await expect(page.getByText(loggedIn(customer.first_name, customer.last_name), { exact: true })).toBeVisible();
    await checkout.proceed2.click();
    await checkout.fillBilling(data.lookup);
    await expect(checkout.state).not.toHaveValue('');
    await expect(checkout.proceed3).toBeEnabled();
    await checkout.proceed3.click();
  });

  let invoiceNumber;
  await test.step('6 pay with Cash on Delivery and confirm', async () => {
    await checkout.paymentMethod.selectOption({ label: 'Cash on Delivery' });
    await checkout.finish.click();
    await expect(checkout.paymentSuccess).toHaveText('Payment was successful');
    await expect(checkout.finish).toHaveText('Confirm');
    await checkout.finish.click();
    await expect(checkout.orderConfirmation).toBeVisible();
    invoiceNumber = (await checkout.orderConfirmation.textContent()).match(/INV-\d{10}/)[0];
  });

  await test.step('7 the invoice is listed with the cart total', async () => {
    const account = new AccountPage(page);
    await account.gotoInvoices();
    await expect(account.invoiceRow(invoiceNumber)).toHaveCount(1);
    await expect(account.invoiceRow(invoiceNumber)).toContainText(total);
  });

  expect(insecure, 'requests that started with http://').toEqual([]);
});
