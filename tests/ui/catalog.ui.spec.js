// UI tests, areas CAT and PROD: product list, paging, search, category filter, product details.
const { test, expect } = require('../../src/fixtures/test');
const { HomePage } = require('../../src/pages/home.page');
const { ProductPage } = require('../../src/pages/product.page');

const cardIds = (home) => home.cards.evaluateAll((els) => els.map((e) => e.getAttribute('data-test').replace('product-', '')));

test('TC-CAT-001 FR-CAT-01 the home page lists 9 product cards @P1 @smoke', async ({ page }) => {
  const home = new HomePage(page);
  await home.goto();
  await expect(home.cards).toHaveCount(9);
  await expect(home.names).toHaveCount(9);
  const prices = await home.prices.allTextContents();
  expect(prices).toHaveLength(9);
  for (const p of prices) {
    expect(p.trim()).toMatch(/^\$\d+\.\d{2}$/);
    const value = Number(p.trim().slice(1));
    expect(value).toBeGreaterThanOrEqual(1);
    expect(value).toBeLessThanOrEqual(100);
  }
});

test('TC-CAT-002 FR-CAT-02 the next page shows other products @P1', async ({ page }) => {
  const home = new HomePage(page);
  await home.goto();
  await expect(home.cards).toHaveCount(9);
  const first = await cardIds(home);
  await home.next.click();
  await expect(home.card(first[0])).toHaveCount(0);
  await expect(home.cards.first()).toBeVisible();
  const second = await cardIds(home);
  expect(second.filter((id) => first.includes(id))).toEqual([]);
});

test('TC-CAT-005 FR-CAT-03 a search shows only matching names @P1', async ({ page }) => {
  const home = new HomePage(page);
  await home.goto();
  await expect(home.cards).toHaveCount(9);
  const answer = page.waitForResponse((r) => r.url().includes('/products/search'));
  await home.search('hammer');
  const found = (await (await answer).json()).data.map((p) => p.name);
  await expect(page.getByTestId('search-caption')).toHaveText('Searched for: hammer');
  await expect(home.names).toHaveText(found); // the list shows the answer of this search, not the list before it
  const names = await home.names.allTextContents();
  expect(names.length).toBeGreaterThan(0);
  for (const name of names) expect(name.toLowerCase()).toContain('hammer');
});

test('TC-CAT-013 FR-CAT-08 filter by the category Hammer @P1', async ({ page, api }) => {
  const tree = await (await api.get('/categories/tree')).json();
  const find = (nodes) => { for (const n of nodes) { if (n.name === 'Hammer') return n; const hit = find(n.sub_categories || []); if (hit) return hit; } return null; };
  const category = find(tree);
  expect(category, 'the category Hammer exists in GET /categories/tree').toBeTruthy();
  const allowed = (await api.allProducts({ by_category: category.id })).map((p) => p.id);
  const home = new HomePage(page);
  await home.goto();
  await expect(home.cards).toHaveCount(9);
  const before = await cardIds(home);
  await home.categoryCheckbox(category.id).check();
  await expect.poll(async () => (await cardIds(home)).join()).not.toBe(before.join());
  const shown = await cardIds(home);
  expect(shown.length).toBeGreaterThan(0);
  expect(shown.filter((id) => !allowed.includes(id))).toEqual([]);
});

test('TC-PROD-001 FR-PROD-01 API-10 the details page shows the data of the API @P1', async ({ page, api }) => {
  const product = await api.productInStock();
  const details = new ProductPage(page);
  await details.goto(product.id);
  await expect(details.name).toHaveText(product.name);
  await expect(details.price).toHaveText(product.price.toFixed(2));
  await expect(details.description).toBeVisible();
  await expect(details.addToCart).toBeEnabled();
});

test('TC-PROD-011 FR-PROD-04 an out-of-stock product cannot be added to the cart @P1 @negative', async ({ page, api }) => {
  const product = (await api.allProducts()).find((p) => p.in_stock === false);
  test.skip(!product, 'the catalog has no product with in_stock = false at the moment');
  const details = new ProductPage(page);
  await details.goto(product.id);
  await expect(details.name).toHaveText(product.name);
  await expect(details.outOfStock).toBeVisible();
  await expect(details.addToCart).toBeDisabled();
  await expect(details.quantity).toBeDisabled();
});
