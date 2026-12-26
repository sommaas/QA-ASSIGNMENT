// Setup project: makes sure the project account exists (the demo database is reset about every hour),
// then logs in ONCE through the form and saves the browser state for the UI tests.
const fs = require('fs');
const path = require('path');
const { test, expect, env, STATE_FILE } = require('../../src/fixtures/test');
const { LoginPage } = require('../../src/pages/login.page');
const { Header } = require('../../src/pages/header');

test('the project account exists and its login is saved', async ({ page, api }) => {
  // Correct credentials only: a failed login would count towards the lock of the account (FR-AUTH-11).
  const first = await api.login(env.user.email, env.user.password);
  if (first.status() === 401) {
    const reg = await api.post('/users/register', { data: { first_name: env.user.firstName, last_name: env.user.lastName, email: env.user.email, password: env.user.password, dob: '1995-05-15' } });
    expect(reg.status(), 'register the project account again after a reset').toBe(201);
  } else {
    expect(first.status(), 'login of the project account').toBe(200);
  }
  const login = new LoginPage(page);
  await login.goto();
  await login.login(env.user.email, env.user.password);
  await expect(page).toHaveURL(/\/account$/);
  await expect(new Header(page).userMenu).toBeVisible();
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  await page.context().storageState({ path: STATE_FILE });
});
