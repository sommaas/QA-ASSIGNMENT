// UI tests, area ACC: change password, invoice list.
const { test, expect } = require('../../src/fixtures/test');
const data = require('../../src/fixtures/data');
const { AccountPage } = require('../../src/pages/account.page');

test('TC-ACC-008 FR-ACC-04 a wrong current password is refused in the form @P1 @negative', async ({ api, customers, pageAs }) => {
  const customer = await customers.create();
  const page = await pageAs(customer.token);
  const account = new AccountPage(page);
  await account.gotoProfile();
  await expect(account.firstName).toHaveValue(customer.first_name); // the profile has loaded
  const next = data.password();
  await account.currentPassword.fill(`${customer.password}x`);
  await account.newPassword.fill(next);
  await account.newPasswordConfirm.fill(next);
  const answer = page.waitForResponse((r) => r.url().endsWith('/users/change-password'));
  await account.changePasswordSubmit.click();
  expect((await answer).status()).toBe(400);
  await expect(page.getByText('Your current password does not matches with the password.', { exact: true })).toBeVisible();
  expect((await api.login(customer.email, customer.password)).status()).toBe(200); // the old password still logs in
  expect((await api.login(customer.email, next)).status()).toBe(401); // and the new one was not stored
});

// Leaves 1 order and 1 user in the demo: Chromium only (the journey shows the invoice list on the 3 engines).
test('TC-ACC-012 FR-ACC-07 the invoice list shows an own order @P1 @chromium-only', async ({ api, customers, pageAs }) => {
  const customer = await customers.create();
  const [product] = await api.productsForOrder();
  const res = await api.placeOrder(customer.token, await api.createCart([{ product, quantity: 1 }]));
  expect(res.status()).toBe(201);
  const invoice = await res.json();
  const page = await pageAs(customer.token);
  const account = new AccountPage(page);
  await account.gotoInvoices();
  await expect(account.invoiceHeaders).toHaveText(['Invoice Number', 'Billing Address', 'Invoice Date', 'Total', '']);
  const row = account.invoiceRow(invoice.invoice_number);
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(invoice.billing_street);
  await expect(row).toContainText(invoice.invoice_date.slice(0, 10));
  await expect(row).toContainText(`$${product.price.toFixed(2)}`);
  await expect(row.getByRole('link', { name: 'Details' })).toBeVisible();
});
