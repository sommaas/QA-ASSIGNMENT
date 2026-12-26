// API tests, area AUTH: registration, login, token checks, logout.
const { test, expect, knownDefect } = require('../../src/fixtures/test');
const data = require('../../src/fixtures/data');

test.describe('registration', () => {
  test('TC-AUTH-001 API-03 NFR-04 register with a valid body @P1', async ({ api, customers }) => {
    const u = data.user();
    const res = await api.post('/users/register', { data: u });
    expect(res.status()).toBe(201);
    const body = await res.json();
    customers.track(body.id);
    expect(body).toMatchObject({ first_name: u.first_name, last_name: u.last_name, email: u.email });
    expect(body.id).toBeTruthy();
    expect(JSON.stringify(body)).not.toContain('"password"');
  });

  test('TC-AUTH-003 FR-AUTH-06 register with an email that is already registered @P1 @negative', async ({ api, customers }) => {
    const existing = await customers.create();
    const res = await api.post('/users/register', { data: data.user({ email: existing.email }) });
    expect(res.status()).toBe(409);
    expect(await res.text()).toContain('A customer with this email address already exists.');
    expect((await api.login(existing.email, existing.password)).status()).toBe(200);
  });

  test('TC-AUTH-005 API-03 register with a first name of 41 characters @P1 @boundary', async ({ api }) => {
    const u = data.user({ first_name: 'a'.repeat(41) });
    const res = await api.post('/users/register', { data: u });
    expect(res.status()).toBe(422);
    expect(await res.text()).toContain('The first name field must not be greater than 40 characters.');
  });

  test('TC-AUTH-006 FR-AUTH-03 register with a password of 7 characters @P1 @boundary', async ({ api }) => {
    const res = await api.post('/users/register', { data: data.user({ password: 'Qa7!xyz' }) });
    expect(res.status()).toBe(422);
    expect(await res.text()).toContain('The password field must be at least 8 characters.');
  });

  test('TC-AUTH-019 FR-AUTH-07 register with an email that has no "@" @P2 @negative @known-defect', async ({ api, customers }, testInfo) => {
    const u = data.user();
    u.email = u.email.replace('@', '');
    const res = await api.post('/users/register', { data: u });
    if (res.status() === 201) customers.track((await res.json()).id); // remove what the defect lets through
    knownDefect(testInfo, 'D2', 'the API accepts an email without "@" (201)');
    expect(res.status()).toBe(422);
  });
});

test.describe('login and token', () => {
  test('TC-AUTH-028 API-01 NFR-05 log in with valid credentials @P1 @smoke', async ({ api, customers }) => {
    const c = await customers.create();
    const res = await api.login(c.email, c.password);
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(typeof body.access_token).toBe('string');
    expect(body.access_token.length).toBeGreaterThan(0);
    expect(body.token_type).toBe('bearer');
    expect(body.expires_in).toBe(300);
  });

  test('TC-AUTH-029 API-02 log in with an email that is not registered @P1 @negative', async ({ api }) => {
    const res = await api.login(`qa${data.marker()}-none@example.com`, data.password());
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'Unauthorized' });
  });

  test('TC-AUTH-030 API-02 log in with a wrong password, once @P1 @negative', async ({ api, customers }) => {
    const c = await customers.create(); // own throwaway user: 1 wrong password, never the shared accounts
    const res = await api.login(c.email, `${c.password}x`);
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'Unauthorized' });
  });

  test('TC-AUTH-031 API-02 log in with an empty body @P1 @negative', async ({ api }) => {
    const res = await api.post('/users/login', { data: {} });
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ error: 'Invalid login request' });
  });

  // API-04: 5 protected endpoints x 2 kinds of missing token, 1 test per row (TC-AUTH-033 to TC-AUTH-042)
  const endpoints = [['GET', '/users/me'], ['GET', '/invoices'], ['GET', '/favorites'], ['POST', '/favorites'], ['GET', '/messages']];
  endpoints.forEach(([method, path], i) => {
    const n = 33 + i * 2;
    test(`TC-AUTH-0${n} API-04 ${method} ${path} with no token is refused @P1 @negative`, async ({ api }) => {
      const res = await api.call(method, path);
      expect(res.status()).toBe(401);
      expect(await res.json()).toEqual({ message: 'Unauthorized' });
    });
    test(`TC-AUTH-0${n + 1} API-04 ${method} ${path} with a malformed token is refused @P1 @negative`, async ({ api }) => {
      const res = await api.call(method, path, { token: 'not-a-token' });
      expect(res.status()).toBe(401);
      expect(await res.json()).toEqual({ message: 'Unauthorized' });
    });
  });

  test('TC-AUTH-043 API-07 NFR-05 logout ends the token @P1', async ({ api, customers }) => {
    const c = await customers.create();
    expect((await api.get('/users/me', { token: c.token })).status()).toBe(200); // positive control
    const out = await api.get('/users/logout', { token: c.token });
    expect(out.status()).toBe(200);
    expect(await out.json()).toEqual({ message: 'Successfully logged out' });
    expect((await api.get('/users/me', { token: c.token })).status()).toBe(401);
  });
});
