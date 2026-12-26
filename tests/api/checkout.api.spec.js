// API tests, area CHK: orders. Every placed order stays in the shared demo until the hourly reset.
const { test, expect } = require('../../src/fixtures/test');

test('TC-CHK-031 API-13 NFR-13 place an order from a cart @P1', async ({ api, userToken }) => {
  const [a, b] = await api.productsForOrder(2);
  const cartId = await api.createCart([{ product: a, quantity: 2 }, { product: b, quantity: 1 }]);
  const res = await api.placeOrder(userToken, cartId);
  expect(res.status()).toBe(201);
  const invoice = await res.json();
  expect(invoice.id).toBeTruthy();
  expect(invoice.invoice_number).toMatch(/^INV-\d{10}$/);
  const me = await (await api.get('/users/me', { token: userToken })).json();
  expect(invoice.user_id).toBe(me.id);
  const expected = 2 * a.price + 1 * b.price;
  expect(Math.abs(Number(invoice.total) - expected)).toBeLessThan(0.005);
  expect(Math.abs(Number(invoice.subtotal) - expected)).toBeLessThan(0.005);
});

test('TC-CHK-032 API-13 an order needs a token @P1 @negative', async ({ api }) => {
  const cartId = await api.createCart([{ product: await api.productInStock(), quantity: 1 }]);
  const res = await api.placeOrder(undefined, cartId);
  expect(res.status()).toBe(401);
  await api.delete(`/carts/${cartId}`);
});

test('TC-CHK-033 API-13 an order without cart_id is refused @P1 @negative', async ({ api, userToken }) => {
  const body = { ...(await api.billingAddress()), payment_method: 'cash-on-delivery', payment_details: {} };
  const res = await api.post('/invoices', { token: userToken, data: body });
  expect(res.status()).toBe(422);
  expect(await res.text()).toContain('cart');
});
