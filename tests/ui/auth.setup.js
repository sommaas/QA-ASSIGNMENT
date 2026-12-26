// Setup project "setup": logs in ONCE through the form and saves the browser state for the UI tests.
// The project account itself is made sure of by the project "account" (tests/api/account.setup.js), which runs first.
const fs = require('fs');
const path = require('path');
const { test, expect, env, STATE_FILE } = require('../../src/fixtures/test');
const { LoginPage } = require('../../src/pages/login.page');
const { Header } = require('../../src/pages/header');

test('the login of the project account is saved', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.login(env.user.email, env.user.password);
  await expect(page).toHaveURL(/\/account$/);
  await expect(new Header(page).userMenu).toBeVisible();
  fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
  await page.context().storageState({ path: STATE_FILE });
});
