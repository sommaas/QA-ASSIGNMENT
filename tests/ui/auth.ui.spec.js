// UI tests, area AUTH: registration, login, sign out, pages that need a session.
const { test, expect, env, knownDefect } = require('../../src/fixtures/test');
const data = require('../../src/fixtures/data');
const { LoginPage } = require('../../src/pages/login.page');
const { RegisterPage } = require('../../src/pages/register.page');
const { Header } = require('../../src/pages/header');

test('TC-AUTH-056 FR-AUTH-08 log in through the form @P1 @smoke', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.login(env.user.email, env.user.password);
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByTestId('page-title')).toHaveText('My account');
  await expect(new Header(page).userMenu).toContainText(`${env.user.firstName} ${env.user.lastName}`);
});

test('TC-AUTH-057 FR-AUTH-09 log in through the form with an unknown email @P1 @negative', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.login(`qa${data.marker()}-none@example.com`, data.password());
  await expect(login.loginError).toHaveText('Invalid email or password');
  await expect(page).toHaveURL(/\/auth\/login$/);
  await expect(new Header(page).userMenu).toHaveCount(0);
});

test('TC-AUTH-024 FR-AUTH-02 submit the empty registration form @P1 @negative', async ({ page }) => {
  const register = new RegisterPage(page);
  let sent = 0;
  page.on('request', (r) => { if (r.method() === 'POST' && r.url().endsWith('/users/register')) sent++; });
  await register.goto();
  await register.submit.click();
  for (const message of ['First name is required', 'Last name is required', 'Date of Birth is required', 'Country is required', 'Postcode is required', 'House number is required', 'Street is required', 'City is required', 'State is required', 'Phone is required.', 'Email is required', 'Password is required']) {
    await expect(page.getByText(message, { exact: true }), message).toBeVisible();
  }
  expect(sent).toBe(0);
});

test('TC-AUTH-023 FR-AUTH-01 register through the form with valid data @P1', async ({ page, api, customers }) => {
  const u = data.user({ phone: '0123456789' });
  const register = new RegisterPage(page);
  await register.goto();
  await register.fill(u, data.lookup);
  await expect(register.state).not.toHaveValue(''); // filled by the app's postcode lookup
  const answer = page.waitForResponse((r) => r.url().endsWith('/users/register') && r.request().method() === 'POST');
  await register.submit.click();
  const status = (await answer).status();
  // the new account is found through the API, so that it is deleted even when an assertion below fails
  const login = await api.login(u.email, u.password);
  if (login.status() === 200) customers.track((await (await api.get('/users/me', { token: (await login.json()).access_token })).json()).id);
  expect(status).toBe(201);
  await expect(page).toHaveURL(/\/auth\/login$/);
  await expect(new Header(page).signIn).toBeVisible();
  expect(login.status()).toBe(200);
});

test('TC-AUTH-055 FR-AUTH-13 the forgot-password form needs an email @P1 @negative', async ({ page }) => {
  const login = new LoginPage(page);
  let sent = 0;
  page.on('request', (r) => { if (r.url().endsWith('/users/forgot-password')) sent++; });
  await login.gotoForgotPassword();
  await login.forgotSubmit.click();
  await expect(page.getByText('Email is required', { exact: true })).toBeVisible();
  expect(sent).toBe(0); // the request is never sent for a real account (SRS 2.3)
});

test('TC-AUTH-062 FR-AUTH-12 sign out @P1 @known-defect', async ({ api, customers, pageAs }, testInfo) => {
  const c = await customers.create();
  const page = await pageAs(c.token);
  const header = new Header(page);
  await page.goto('/');
  await header.logout();
  await expect(header.signIn).toBeVisible();
  await page.goto('/account');
  await expect(page).toHaveURL(/\/auth\/login$/);
  knownDefect(testInfo, 'D52', 'the UI sign out sends no GET /users/logout; the previous token still answers 200');
  expect((await api.get('/users/me', { token: c.token })).status()).toBe(401);
});

// FR-AUTH-14: 1 test per page (TC-AUTH-063 to TC-AUTH-068)
['/account', '/account/profile', '/account/invoices', '/account/favorites', '/account/messages', '/admin/dashboard'].forEach((path, i) => {
  const ids = path === '/admin/dashboard' ? 'FR-AUTH-14 FR-ADM-01' : 'FR-AUTH-14';
  test(`TC-AUTH-0${63 + i} ${ids} a guest who opens ${path} is sent to login @P1 @negative`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/auth\/login$/);
    await expect(new LoginPage(page).submit).toBeVisible();
  });
});
