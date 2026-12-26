// UI tests, area CART: add to cart, cart lines and totals, change a quantity, remove a line.
const { test, expect, placeCart } = require('../../src/fixtures/test');
const { ProductPage } = require('../../src/pages/product.page');
const { CheckoutPage } = require('../../src/pages/checkout.page');
const { Header } = require('../../src/pages/header');

const money = (n) => `$${(Math.round(n * 100) / 100).toFixed(2)}`;
const FEEDBACK = { timeout: 3000 }; // NFR-14: feedback within 3 seconds

test('TC-CART-001 FR-CART-01 NFR-14 add a product to the cart @P1 @smoke', async ({ page, api }) => {
  const product = await api.productInStock();
  const details = new ProductPage(page);
  await details.goto(product.id);
  await expect(details.name).toHaveText(product.name);
  await details.addToCart.click();
  await expect(page.getByText('Product added to shopping cart.', { exact: true })).toBeVisible(FEEDBACK);
  await expect(new Header(page).cartQuantity).toHaveText('1');
});

test('TC-CART-003 FR-CART-03 NFR-13 the cart shows each line and the totals @P1', async ({ page, api }) => {
  const a = await api.productInStock(0);
  const b = await api.productInStock(1);
  await placeCart(page, await api.createCart([{ product: a, quantity: 2 }, { product: b, quantity: 1 }]), 3);
  const cart = new CheckoutPage(page);
  await cart.goto();
  await expect(cart.titles).toHaveCount(2);
  for (const [product, quantity] of [[a, 2], [b, 1]]) {
    const line = cart.line(product.name);
    await expect(line.quantity).toHaveValue(String(quantity));
    await expect(line.price).toHaveText(money(product.price));
    await expect(line.linePrice).toHaveText(money(quantity * product.price));
  }
  await expect(cart.cartTotal).toHaveText(money(2 * a.price + b.price));
  for (const amount of [...await page.getByTestId('product-price').allTextContents(), ...await cart.linePrices.allTextContents(), await cart.cartTotal.textContent()]) {
    expect(amount.trim()).toMatch(/^\$\d+\.\d{2}$/);
  }
});

test('TC-CART-004 FR-CART-04 NFR-14 change a quantity in the cart @P1', async ({ page, api }) => {
  const product = await api.productInStock();
  const cartId = await api.createCart([{ product, quantity: 1 }]);
  await placeCart(page, cartId, 1);
  const cart = new CheckoutPage(page);
  await cart.goto();
  const line = cart.line(product.name);
  await expect(line.linePrice).toHaveText(money(product.price));
  await line.quantity.fill('3');
  await line.quantity.blur();
  await expect(page.getByText('Product quantity updated.', { exact: true })).toBeVisible(FEEDBACK);
  await expect(line.linePrice).toHaveText(money(3 * product.price));
  await expect(cart.cartTotal).toHaveText(money(3 * product.price));
  expect((await (await api.get(`/carts/${cartId}`)).json()).cart_items[0].quantity).toBe(3);
});

test('TC-CART-008 FR-CART-06 NFR-14 remove a line from the cart @P1', async ({ page, api }) => {
  const a = await api.productInStock(0);
  const b = await api.productInStock(1);
  await placeCart(page, await api.createCart([{ product: a, quantity: 1 }, { product: b, quantity: 1 }]), 2);
  const cart = new CheckoutPage(page);
  await cart.goto();
  await expect(cart.titles).toHaveCount(2);
  await cart.line(a.name).remove.click();
  await expect(page.getByText('Product deleted.', { exact: true })).toBeVisible(FEEDBACK);
  await expect(cart.line(a.name).row).toHaveCount(0);
  await expect(cart.line(b.name).row).toHaveCount(1);
  await expect(cart.cartTotal).toHaveText(money(b.price));
});
