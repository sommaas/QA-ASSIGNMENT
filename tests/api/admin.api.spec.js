// API tests, area ADM: admin-only endpoints and writes (API-05, API-20, API-22).
const { test, expect, knownDefect } = require('../../src/fixtures/test');
const { ApiClient } = require('../../src/api/client');
const data = require('../../src/fixtures/data');

const newBrand = () => { const m = data.marker(); return { name: `Qa${m} Brand`, slug: `qa${m}-brand` }; };

test('TC-ADM-023 API-05 API-18 a customer token is refused on the user list @P1 @negative', async ({ api, customers }) => {
  const c = await customers.create();
  const res = await api.get('/users', { token: c.token });
  expect(res.status()).toBe(403);
  expect(await res.json()).toEqual({ message: 'Forbidden' });
});

test('TC-ADM-024 API-05 a customer token is refused on a report @P1 @negative', async ({ api, customers }) => {
  const c = await customers.create();
  const res = await api.get('/reports/total-sales-of-years', { token: c.token });
  expect(res.status()).toBe(403);
  expect(await res.json()).toEqual({ message: 'Forbidden' });
});

test.describe('own brand', () => {
  let brand;
  test.beforeEach(async ({ api, adminToken }) => {
    const res = await api.post('/brands', { token: adminToken, data: newBrand() });
    brand = await res.json();
  });
  test.afterEach(async ({ api, adminToken }) => { await api.delete(`/brands/${brand.id}`, { token: adminToken }); });

  test('TC-ADM-025 API-20 a brand cannot be deleted with no token @P2 @negative', async ({ api }) => {
    const res = await api.delete(`/brands/${brand.id}`);
    expect(res.status()).toBe(401);
    expect(await res.json()).toEqual({ message: 'Unauthorized' });
    expect((await api.get(`/brands/${brand.id}`)).status()).toBe(200);
  });

  test('TC-ADM-026 API-20 a brand cannot be deleted with a customer token @P2 @negative', async ({ api, customers }) => {
    const c = await customers.create();
    const res = await api.delete(`/brands/${brand.id}`, { token: c.token });
    expect(res.status()).toBe(403);
    expect(await res.json()).toEqual({ message: 'Forbidden' });
    expect((await api.get(`/brands/${brand.id}`)).status()).toBe(200);
  });

  test('TC-ADM-027 API-20 an admin deletes a brand @P2', async ({ api, adminToken }) => {
    expect((await api.delete(`/brands/${brand.id}`, { token: adminToken })).status()).toBe(204);
    expect((await api.get(`/brands/${brand.id}`)).status()).toBe(404);
  });
});

test('TC-ADM-042 API-22 an admin creates a brand @P1', async ({ api, adminToken }) => {
  const b = newBrand();
  const res = await api.post('/brands', { token: adminToken, data: b });
  expect(res.status()).toBeGreaterThanOrEqual(200);
  expect(res.status()).toBeLessThan(300);
  const { id } = await res.json();
  expect(id).toBeTruthy();
  const read = await api.get(`/brands/${id}`);
  expect(read.status()).toBe(200);
  expect((await read.json()).name).toBe(b.name);
  await api.delete(`/brands/${id}`, { token: adminToken });
});

test('TC-ADM-029 API-22 a brand cannot be created with no token @P1 @negative @known-defect', async ({ api, adminToken }, testInfo) => {
  const b = newBrand();
  const res = await api.post('/brands', { data: b });
  if (res.status() < 300) await api.delete(`/brands/${(await res.json()).id}`, { token: adminToken }); // remove what the defect lets through
  knownDefect(testInfo, 'D44', 'a brand is created with no token (201)');
  expect(res.status()).toBe(401);
});

test.describe('order status @isolation', () => {
  // 1 order of the project account for this block; each test reads the status right before it acts.
  let invoice;
  test.beforeAll(async ({ playwright, tokens }) => {
    const request = await playwright.request.newContext();
    const api = new ApiClient(request);
    const cartId = await api.createCart([{ product: (await api.productsForOrder())[0], quantity: 1 }]);
    const res = await api.placeOrder(await tokens.user(), cartId);
    if (res.status() !== 201) throw new Error(`the order of the owner answered ${res.status()}`);
    invoice = await res.json();
    await request.dispose();
  });

  test('TC-ADM-045 API-22 an order status outside the list is refused @P1 @negative', async ({ api, adminToken }) => {
    const res = await api.put(`/invoices/${invoice.id}/status`, { token: adminToken, data: { status: 'LOST' } });
    expect(res.status()).toBe(422);
    expect(await res.text()).toContain('The selected status is invalid.');
  });

  test("TC-ADM-043 API-22 NFR-06 customer B cannot change the status of the owner's order @P1 @negative @known-defect", async ({ api, userToken, customers }, testInfo) => {
    const b = await customers.create();
    const before = (await (await api.get(`/invoices/${invoice.id}`, { token: userToken })).json()).status;
    expect(before, 'positive control: the owner reads the status').toBeTruthy();
    const target = before === 'ON_HOLD' ? 'AWAITING_FULFILLMENT' : 'ON_HOLD';
    const res = await api.put(`/invoices/${invoice.id}/status`, { token: b.token, data: { status: target } });
    knownDefect(testInfo, 'D40', "any customer token changes the status of another customer's order (200)");
    expect(res.status()).toBe(403);
    expect((await (await api.get(`/invoices/${invoice.id}`, { token: userToken })).json()).status).toBe(before);
  });
});
