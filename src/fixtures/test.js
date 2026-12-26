// Fixtures shared by all tests: API client, tokens, throwaway users, signed-in pages, carts placed in the browser.
const fs = require('fs');
const path = require('path');
const base = require('@playwright/test');
const env = require('./env');
const { ApiClient } = require('../api/client');

const STATE_FILE = path.join(__dirname, '..', '..', '.auth', 'user.json');
const MAX_TOKEN_AGE_MS = 200_000; // a token lives 300 seconds (SRS API-06); a stored login is used for at most 200

const stateFor = (token) => ({ cookies: [], origins: [{ origin: env.baseURL, localStorage: [{ name: 'auth-token', value: token }] }] });

const test = base.test.extend({
  /** Unauthenticated API client. */
  api: async ({ request }, use) => { await use(new ApiClient(request)); },

  /** Worker-wide token store: one login per account, renewed before the token is 200 seconds old. */
  tokens: [async ({ playwright }, use) => {
    const request = await playwright.request.newContext();
    const client = new ApiClient(request);
    const cache = {};
    const get = async (who) => {
      if (!cache[who] || Date.now() - cache[who].at > MAX_TOKEN_AGE_MS) cache[who] = { token: await client.token(env[who].email, env[who].password), at: Date.now() };
      return cache[who].token;
    };
    await use({ user: () => get('user'), admin: () => get('admin') });
    await request.dispose();
  }, { scope: 'worker' }],

  userToken: async ({ tokens }, use) => { await use(await tokens.user()); },
  adminToken: async ({ tokens }, use) => { await use(await tokens.admin()); },

  /** Makes throwaway customers through the API and deletes them afterwards with the admin token. */
  customers: async ({ api, tokens }, use) => {
    const made = [];
    await use({ create: async (overrides) => { const c = await api.createCustomer(overrides); made.push(c.id); return c; }, track: (id) => made.push(id) });
    // A user with an order or a reply answers 409 and stays until the hourly reset (ADR 0002, C12).
    for (const id of made) await api.deleteUser(id, await tokens.admin());
  },

  /** A page signed in as the project account: the login saved by the setup project while it is fresh, else a new API login. */
  userPage: async ({ browser, tokens }, use) => {
    const fresh = fs.existsSync(STATE_FILE) && Date.now() - fs.statSync(STATE_FILE).mtimeMs < MAX_TOKEN_AGE_MS;
    const context = await browser.newContext({ storageState: fresh ? STATE_FILE : stateFor(await tokens.user()) });
    await use(await context.newPage());
    await context.close();
  },

  /** Opens a page signed in with any token (throwaway customer, admin). */
  pageAs: async ({ browser }, use) => {
    const contexts = [];
    await use(async (token) => { const c = await browser.newContext({ storageState: stateFor(token) }); contexts.push(c); return c.newPage(); });
    for (const c of contexts) await c.close();
  },
});

/** Places a cart made through the API in the browser. The app needs both keys (design-checks E2). */
async function placeCart(page, cartId, quantity) {
  await page.addInitScript(([id, q]) => {
    if (sessionStorage.getItem('qa_cart_placed') !== null) return; // once per tab: a later page load must not bring the cart back
    sessionStorage.setItem('qa_cart_placed', '1'); sessionStorage.setItem('cart_id', id); sessionStorage.setItem('cart_quantity', q);
  }, [cartId, String(quantity)]);
}

/**
 * Marks the rest of a test as expected to fail because of a possible defect of SRS 7.1 (QA strategy, section 5).
 * Call it right before the one assertion that the normal version is known to break.
 */
function knownDefect(testInfo, id, note) {
  if (env.target !== 'normal') return; // the buggy version is compared, not marked
  testInfo.annotations.push({ type: 'known-defect', description: `${id}: ${note}` });
  testInfo.fail(true, `${id}: ${note}`);
}

module.exports = { test, expect: base.expect, env, placeCart, knownDefect, STATE_FILE };
