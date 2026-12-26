// Thin client for the Toolshop REST API. It returns Playwright APIResponse objects; assertions stay in the tests.
const env = require('../fixtures/env');
const data = require('../fixtures/data');

class ApiClient {
  /** @param {import('@playwright/test').APIRequestContext} request */
  constructor(request) {
    this.request = request;
  }

  async call(method, path, { token, data: body, params, headers } = {}) {
    const h = { Accept: 'application/json', ...(headers || {}) };
    if (token) h.Authorization = `Bearer ${token}`;
    const send = () => this.request.fetch(env.apiURL + path, { method, headers: h, data: body, params, maxRedirects: 0 });
    // A dropped connection (ECONNRESET) is sent once more; an HTTP answer of any status is never retried.
    return send().catch((e) => { if (/ECONNRESET|socket hang up|ETIMEDOUT/.test(e.message)) return send(); throw e; });
  }
  get(path, o) { return this.call('GET', path, o); }
  post(path, o) { return this.call('POST', path, o); }
  put(path, o) { return this.call('PUT', path, o); }
  patch(path, o) { return this.call('PATCH', path, o); }
  delete(path, o) { return this.call('DELETE', path, o); }

  login(email, password) { return this.post('/users/login', { data: { email, password } }); }

  /** Logs in and returns the token. Throws with the status only: no credential is put in the message. */
  async token(email, password) {
    const res = await this.login(email, password);
    if (res.status() !== 200) throw new Error(`login answered ${res.status()}`);
    return (await res.json()).access_token;
  }

  /** Registers a throwaway customer and returns { id, email, password, token }. */
  async createCustomer(overrides) {
    const u = data.user(overrides);
    const res = await this.post('/users/register', { data: u });
    if (res.status() !== 201) throw new Error(`register answered ${res.status()}`);
    const { id } = await res.json();
    return { ...u, id, token: await this.token(u.email, u.password) };
  }

  deleteUser(id, adminToken) { return this.delete(`/users/${id}`, { token: adminToken }); }

  /** All products of all pages of GET /products (optional query). */
  async allProducts(params = {}) {
    const out = [];
    for (let page = 1; ; page++) {
      const body = await (await this.get('/products', { params: { ...params, page } })).json();
      out.push(...body.data);
      if (page >= body.last_page) return out;
    }
  }

  /** A product that is in stock and inside the price range the home page shows by default (1 to 100). */
  /**
   * n different products in stock for a test that places an order, picked at random from page 1.
   * Seen live on 2026-12-26: when every run ordered the first product of the list, it went out of stock within the hour.
   */
  async productsForOrder(n = 1) {
    // "Thor Hammer" is left out: the cart API allows 1 of it per cart
    // (POST /carts/{id} with quantity 2 → 400 "You can only have one Thor Hammer in the cart.", seen on 2026-12-26).
    const page1 = (await (await this.get('/products', { params: { between: 'price,1,100' } })).json()).data.filter((p) => p.in_stock && p.name !== 'Thor Hammer');
    const picked = [];
    while (picked.length < n && page1.length) picked.push(page1.splice(Math.floor(Math.random() * page1.length), 1)[0]);
    return picked;
  }

  async productInStock(skip = 0) {
    const page1 = (await (await this.get('/products', { params: { between: 'price,1,100' } })).json()).data;
    return page1.filter((p) => p.in_stock)[skip];
  }

  /** Creates a cart with the given lines [{ product, quantity }] and returns its id. */
  async createCart(lines) {
    const { id } = await (await this.post('/carts')).json();
    for (const line of lines) {
      const res = await this.post(`/carts/${id}`, { data: { product_id: line.product.id, quantity: line.quantity } });
      // A refused line would give a cart that is not the one the test asked for: stop here with the reason.
      if (res.status() !== 200) throw new Error(`createCart: ${line.quantity} x "${line.product.name}" was refused with ${res.status()} ${await res.text()}`);
    }
    return id;
  }

  async billingAddress() {
    const res = await this.get('/postcode-lookup', { params: data.lookup });
    const a = await res.json();
    return { billing_street: a.street, billing_city: a.city, billing_state: a.state, billing_country: data.lookup.country, billing_postal_code: data.lookup.postcode };
  }

  /** Places an order (cash on delivery) for a cart. Leaves 1 order in the demo: it cannot be deleted. */
  async placeOrder(token, cartId, overrides = {}) {
    const body = { cart_id: cartId, ...(await this.billingAddress()), payment_method: 'cash-on-delivery', payment_details: {}, ...overrides };
    return this.post('/invoices', { token, data: body });
  }
}

module.exports = { ApiClient };
