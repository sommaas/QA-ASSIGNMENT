// UI tests, area ADM: who can open the admin pages (FR-ADM-01).
const { test, expect } = require('../../src/fixtures/test');
const { LoginPage } = require('../../src/pages/login.page');

['/admin/users', '/admin/orders', '/admin/brands'].forEach((path, i) => {
  test(`TC-ADM-00${1 + i} FR-ADM-01 a guest who opens ${path} is sent to login @P1 @negative`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/auth\/login$/);
    await expect(new LoginPage(page).submit).toBeVisible();
  });
});

['/admin/dashboard', '/admin/users', '/admin/orders'].forEach((path, i) => {
  test(`TC-ADM-00${4 + i} FR-ADM-01 a customer who opens ${path} is sent to login @P1 @negative`, async ({ api, customers, pageAs }) => {
    const customer = await customers.create();
    const page = await pageAs(customer.token);
    await page.goto('/account');
    await expect(page.getByTestId('page-title')).toHaveText('My account'); // positive control: the customer is signed in
    await page.goto(path);
    await expect(page).toHaveURL(/\/auth\/login$/);
    expect((await api.get('/users/me', { token: customer.token })).status()).toBe(200); // still signed in
  });
});

test('TC-ADM-007 FR-ADM-01 an admin opens the admin dashboard @P1', async ({ adminToken, pageAs }) => {
  const page = await pageAs(adminToken);
  await page.goto('/admin/dashboard');
  await expect(page.getByTestId('page-title')).toHaveText('Sales over the years');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(page.getByTestId('nav-admin-orders')).toBeAttached();
});
