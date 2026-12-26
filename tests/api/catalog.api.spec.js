// API tests, areas CAT and PROD: product list, product by ID, search, error bodies.
const { test, expect, knownDefect } = require('../../src/fixtures/test');

test('TC-CAT-021 API-08 the product list has the paging fields @P1 @smoke', async ({ api }) => {
  const res = await api.get('/products');
  expect(res.status()).toBe(200);
  const body = await res.json();
  for (const key of ['current_page', 'data', 'from', 'to', 'per_page', 'total', 'last_page']) expect(body).toHaveProperty(key);
  expect(body.per_page).toBe(9);
  expect(body.data.length).toBeGreaterThan(0);
  expect(body.data.length).toBeLessThanOrEqual(9);
  expect(body.last_page).toBe(Math.ceil(body.total / 9));
});

test('TC-CAT-022 API-08 page 2 holds other products than page 1 @P1 @boundary', async ({ api }) => {
  const p1 = await (await api.get('/products')).json();
  const res = await api.get('/products', { params: { page: 2 } });
  expect(res.status()).toBe(200);
  const p2 = await res.json();
  expect(p2.current_page).toBe(2);
  const first = new Set(p1.data.map((p) => p.id));
  expect(p2.data.length).toBeGreaterThan(0);
  expect(p2.data.filter((p) => first.has(p.id))).toEqual([]);
});

test('TC-CAT-023 API-08 a page beyond the last page is empty @P1 @boundary', async ({ api }) => {
  const { last_page } = await (await api.get('/products')).json();
  const res = await api.get('/products', { params: { page: last_page + 1 } });
  expect(res.status()).toBe(200);
  expect((await res.json()).data).toEqual([]);
});

test('TC-PROD-002 API-10 read a product by ID @P1', async ({ api }) => {
  const [product] = (await (await api.get('/products')).json()).data;
  const res = await api.get(`/products/${product.id}`);
  expect(res.status()).toBe(200);
  const body = await res.json();
  for (const key of ['id', 'name', 'description', 'price', 'in_stock', 'brand', 'category', 'product_image']) expect(body).toHaveProperty(key);
  expect(body.id).toBe(product.id);
  expect(typeof body.price).toBe('number');
  expect(typeof body.in_stock).toBe('boolean');
});

test('TC-CAT-043 API-18 API-10 an unknown product ID gives the 404 body @P1 @negative', async ({ api }) => {
  const res = await api.get('/products/does-not-exist');
  expect(res.status()).toBe(404);
  expect(await res.json()).toEqual({ message: 'Requested item not found' });
});

test('TC-CAT-044 API-18 an unsupported method gives the 405 body @P2 @negative', async ({ api }) => {
  const res = await api.delete('/products');
  expect(res.status()).toBe(405);
  expect(await res.json()).toEqual({ message: 'Method is not allowed for the requested route' });
});

// Search: the expected list is computed from all products, so the test does not depend on the demo data.
async function search(api, term) {
  const found = [];
  for (let page = 1; ; page++) {
    const body = await (await api.get('/products/search', { params: { q: term, page } })).json();
    found.push(...body.data);
    if (page >= body.last_page) return found;
  }
}

test('TC-CAT-024 FR-CAT-03 API-09 search for a whole word of a name @P1', async ({ api }) => {
  const all = await api.allProducts();
  const term = all[0].name.split(' ').find((w) => w.length >= 4).toLowerCase();
  const expected = all.filter((p) => p.name.toLowerCase().includes(term)).map((p) => p.name).sort();
  const found = (await search(api, term)).map((p) => p.name).sort();
  for (const name of found) expect(name.toLowerCase()).toContain(term);
  expect(expected.filter((n) => !found.includes(n)), 'products with the term in the name that the search did not return').toEqual([]);
});

test('TC-CAT-027 FR-CAT-03 API-09 search for the end of a word @P1 @known-defect', async ({ api }, testInfo) => {
  const all = await api.allProducts();
  const words = [...new Set(all.flatMap((p) => p.name.toLowerCase().split(/[^a-z]+/)).filter((w) => w.length >= 4))];
  // a whole word of one name that is also the end of a longer word of another name
  const term = words.find((w) => words.some((o) => o !== w && o.endsWith(w)));
  test.skip(!term, 'no product name ends with a word of another name in the current catalog');
  const expected = all.filter((p) => p.name.toLowerCase().includes(term)).map((p) => p.name).sort();
  const found = (await search(api, term)).map((p) => p.name);
  expect(found.length, 'positive control: the search returns products').toBeGreaterThan(0);
  knownDefect(testInfo, 'D18', 'the search misses names in which the term is the end of a longer word');
  expect(expected.filter((n) => !found.includes(n))).toEqual([]);
});
