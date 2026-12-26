// API tests, area CART.
const { test, expect } = require('../../src/fixtures/test');

test('TC-CART-012 API-11 create a cart and add a product @P1', async ({ api }) => {
  const product = await api.productInStock();
  const created = await api.post('/carts');
  expect(created.status()).toBe(201);
  const { id } = await created.json();
  expect(id).toBeTruthy();
  const added = await api.post(`/carts/${id}`, { data: { product_id: product.id, quantity: 2 } });
  expect(added.status()).toBe(200);
  expect(await added.json()).toEqual({ result: 'item added or updated' });
  const cart = await (await api.get(`/carts/${id}`)).json();
  expect(cart.cart_items).toHaveLength(1);
  expect(cart.cart_items[0]).toMatchObject({ quantity: 2, product_id: product.id });
  expect((await api.delete(`/carts/${id}`)).status()).toBe(204);
});

const invalid = [
  ['TC-CART-016', 0, 'The quantity field must be at least 1.'],
  ['TC-CART-020', 100, 'The quantity field must not be greater than 99.'],
  ['TC-CART-021', 1.5, 'The quantity field must be an integer.'],
];
for (const [id, quantity, message] of invalid) {
  test(`${id} API-12 add a product with the quantity ${quantity} @P2 @boundary`, async ({ api }) => {
    const product = await api.productInStock();
    const cartId = await api.createCart([]);
    const res = await api.post(`/carts/${cartId}`, { data: { product_id: product.id, quantity } });
    expect(res.status()).toBe(422);
    expect(await res.text()).toContain(message);
    expect((await (await api.get(`/carts/${cartId}`)).json()).cart_items).toHaveLength(0);
    await api.delete(`/carts/${cartId}`);
  });
}
