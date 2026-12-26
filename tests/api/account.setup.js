// Setup project "account": makes sure the project account exists (the demo database is reset about every hour).
// API only, no browser: the API tests depend on this project alone, so they can run where the UI is not reachable.
const { test, expect, env } = require('../../src/fixtures/test');

test('the project account exists', async ({ api }) => {
  // Correct credentials only: a failed login would count towards the lock of the account (FR-AUTH-11).
  const first = await api.login(env.user.email, env.user.password);
  if (first.status() === 401) {
    const reg = await api.post('/users/register', { data: { first_name: env.user.firstName, last_name: env.user.lastName, email: env.user.email, password: env.user.password, dob: '1995-05-15' } });
    expect(reg.status(), 'register the project account again after a reset').toBe(201);
  } else {
    expect(first.status(), 'login of the project account').toBe(200);
  }
});
