// API tests, area ACC: own record, favourites, and the data-isolation cases for invoices and user records (NFR-06).
const { test, expect } = require('../../src/fixtures/test');
const { ApiClient } = require('../../src/api/client');

test('TC-ACC-014 API-15 read the own user record @P1', async ({ api, customers }) => {
  const c = await customers.create();
  const res = await api.get(`/users/${c.id}`, { token: c.token });
  expect(res.status()).toBe(200);
  expect((await res.json()).email).toBe(c.email);
});

test('TC-ACC-029 API-16 add, list and delete a favourite @P2', async ({ api, customers }) => {
  const c = await customers.create();
  const product = await api.productInStock();
  const added = await api.post('/favorites', { token: c.token, data: { product_id: product.id } });
  expect(added.status()).toBe(201);
  const fav = await added.json();
  expect(fav).toMatchObject({ product_id: product.id, user_id: c.id });
  const list = await (await api.get('/favorites', { token: c.token })).json();
  expect(list.map((f) => f.id)).toEqual([fav.id]);
  expect((await api.delete(`/favorites/${fav.id}`, { token: c.token })).status()).toBe(204);
  expect(await (await api.get('/favorites', { token: c.token })).json()).toEqual([]);
});

test.describe('data isolation @isolation', () => {
  // 1 order of the project account for the tests of this block: they only read it (test plan 6.1, rule 2).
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

  test("TC-ACC-032 API-14 NFR-06 customer B cannot read the owner's invoice @P1 @negative", async ({ api, userToken, customers }) => {
    const b = await customers.create();
    expect((await api.get(`/invoices/${invoice.id}`, { token: userToken })).status(), 'positive control: the owner reads it').toBe(200);
    const res = await api.get(`/invoices/${invoice.id}`, { token: b.token });
    expect(res.status()).toBe(404);
    expect(await res.json()).toEqual({ message: 'Requested item not found' });
    const list = await api.get('/invoices', { token: b.token });
    expect(list.status()).toBe(200);
    expect((await list.json()).data.filter((i) => i.user_id === invoice.user_id)).toEqual([]);
  });

  test('TC-ACC-033 API-14 an invoice needs a token @P1 @negative', async ({ api }) => {
    expect((await api.get(`/invoices/${invoice.id}`)).status()).toBe(401);
  });

  test("TC-ACC-036 API-15 NFR-06 customer B cannot read or change another customer's user record @P1 @negative", async ({ api, customers }) => {
    // The victim is a second throwaway customer, so that a defect here could never change the project account.
    const victim = await customers.create();
    const b = await customers.create();
    const path = `/users/${victim.id}`;
    const before = await (await api.get(path, { token: victim.token })).json();
    expect(before.email, "positive control: the victim reads the own record").toBe(victim.email);
    const read = await api.get(path, { token: b.token });
    expect(read.status()).toBe(404);
    expect(await read.json()).toEqual({ error: "You are not authorized to view this user." });
    // the same complete body as in the verification V49: an incomplete one is refused with 422 before the owner check
    const full = { first_name: "Changed", last_name: victim.last_name, email: victim.email, dob: victim.dob, phone: "0123456789", address: { street: "Test Street 1", city: "Dhaka", state: "Dhaka", country: "BD", postal_code: "1207" } };
    for (const [method, body] of [["PUT", full], ["PATCH", { first_name: "Changed" }]]) {
      const res = await api.call(method, path, { token: b.token, data: body });
      expect(res.status(), `${method}: ${(await res.text()).slice(0, 200)}`).toBe(403);
      expect(await res.json(), method).toEqual({ error: "You can only update your own data." });
    }
    const del = await api.delete(path, { token: b.token });
    expect(del.status()).toBe(403);
    expect(await del.json()).toEqual({ message: "Forbidden" });
    expect(await (await api.get(path, { token: victim.token })).json()).toEqual(before);
  });
});
