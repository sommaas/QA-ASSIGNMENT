// Task A7, third run: two facts the framework decisions (task A8) depend on.
// Usage: node docs/evidence/tools/verify-api-3.js > docs/evidence/verify-api-output-3.txt
// Read-only except for logins of the project's own account. No token or password is printed.
require('dotenv').config();
const { request } = require('@playwright/test');
const API = process.env.API_URL;
const out = (s) => console.log(String(s).replace(/eyJ[A-Za-z0-9_-]{10,}(\.[A-Za-z0-9_-]*)*/g, '<redacted-token>'));
(async () => {
  out(`# A7 verification through the API, third run\nTarget: ${API}\nDate: ${new Date().toISOString()}`);
  const ctx = await request.newContext({ baseURL: API, extraHTTPHeaders: { Accept: 'application/json' } });
  const login = async () => (await (await ctx.post('/users/login', { data: { email: process.env.USER_EMAIL, password: process.env.USER_PASSWORD } })).json()).access_token;
  const get = (path, token) => ctx.get(path, { headers: { Authorization: `Bearer ${token}` } });

  out('\n=== G1 — can the Playwright API client send the HTTP method QUERY that the UI uses?');
  const q = await ctx.fetch('/products', { method: 'QUERY', data: { page: '0', sort: 'price,asc', between: 'price,1,100', is_rental: 'false' } });
  const qj = await q.json().catch(() => null);
  out(`  QUERY /products with a JSON body -> ${q.status()} total=${qj && qj.total} first="${qj && qj.data && qj.data[0] && qj.data[0].name}" price=${qj && qj.data && qj.data[0] && qj.data[0].price}`);
  const g = await (await ctx.get('/products?sort=price,asc&between=price,1,100&is_rental=false')).json();
  out(`  GET /products with the same filters -> total=${g.total} first="${g.data[0].name}"`);
  const qs = await ctx.fetch('/products/search', { method: 'QUERY', data: { q: 'pliers' } });
  out(`  QUERY /products/search {"q":"pliers"} -> ${qs.status()} total=${(await qs.json().catch(() => ({}))).total}`);

  out('\n=== G2 — token rotation: what happens to a token after a refresh, and to a second login?');
  const t1 = await login();
  const t2 = await login();
  out(`  two logins of the same account: token 1 -> ${(await get('/users/me', t1)).status()}, token 2 -> ${(await get('/users/me', t2)).status()}`);
  const r = await get('/users/refresh', t1);
  const t1b = (await r.json()).access_token;
  out(`  refresh with token 1 -> ${r.status()}`);
  out(`  afterwards: old token 1 -> ${(await get('/users/me', t1)).status()}, new token 1 -> ${(await get('/users/me', t1b)).status()}, token 2 (other login) -> ${(await get('/users/me', t2)).status()}`);
  const again = await get('/users/refresh', t1);
  out(`  refresh again with the OLD token 1 -> ${again.status()} ${(await again.text()).slice(0, 200)}`);
  const noTok = await ctx.get('/users/refresh');
  out(`  refresh without a token -> ${noTok.status()} ${(await noTok.text()).slice(0, 120)}`);
  const bad = await get('/users/refresh', 'not-a-token');
  out(`  refresh with a malformed token -> ${bad.status()} ${(await bad.text()).slice(0, 120)}`);
  const lo = await get('/users/logout', t1b);
  out(`  logout with new token 1 -> ${lo.status()}; token 2 afterwards -> ${(await get('/users/me', t2)).status()}`);
  await get('/users/logout', t2);
  out('\n# End of run');
  await ctx.dispose();
})().catch((e) => { out(`SCRIPT ERROR: ${e.stack}`); process.exitCode = 1; });
