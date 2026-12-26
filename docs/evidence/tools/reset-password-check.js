// Review round STRATEGY-R1, finding 11: after forgot password, does the value that the spec publishes log in?
// Usage: node docs/evidence/tools/reset-password-check.js > docs/evidence/reset-password-check-output.txt
// One throwaway user, made and removed here. Never run against a real account (SRS 2.3). No password or token is printed.
require('dotenv').config();
const crypto = require('crypto');
const spec = require('../openapi.json');
const API = process.env.API_URL;
async function call(method, path, { body, token } = {}) {
  const h = { Accept: 'application/json' };
  if (body !== undefined) h['Content-Type'] = 'application/json';
  if (token) h.Authorization = `Bearer ${token}`;
  const res = await fetch(API + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await res.text();
  let json = null; try { json = JSON.parse(text); } catch { /* not JSON */ }
  return { status: res.status, json, text };
}
const show = (r) => `${r.status} ${r.text.replace(/eyJ[A-Za-z0-9_-]{10,}(\.[A-Za-z0-9_-]*)*/g, '<redacted-token>').slice(0, 120)}`;
(async () => {
  console.log(`# Forgot password on a throwaway user\nTarget: ${API}\nDate: ${new Date().toISOString()}`);
  const description = spec.paths['/users/forgot-password'].post.description;
  const published = (description.match(/`([^`]+)`/) || [])[1];
  console.log(`spec, POST /users/forgot-password, description: "${description}"`);
  const own = `Qa9!${crypto.randomBytes(5).toString('hex')}Zx`;
  const email = `qa-verify-${Date.now()}-reset@example.com`;
  const reg = await call('POST', '/users/register', { body: { first_name: 'Verify', last_name: 'Probereset', email, password: own, dob: '1990-01-01' } });
  console.log(`register a throwaway customer -> ${reg.status}`);
  console.log(`login with the password it registered with -> ${(await call('POST', '/users/login', { body: { email, password: own } })).status}`);
  console.log(`POST /users/forgot-password for it -> ${show(await call('POST', '/users/forgot-password', { body: { email } }))}`);
  console.log(`login with the password it registered with -> ${show(await call('POST', '/users/login', { body: { email, password: own } }))}`);
  const withPublished = await call('POST', '/users/login', { body: { email, password: published } });
  console.log(`login with the value published in the spec -> ${show(withPublished)}`);
  const admin = (await call('POST', '/users/login', { body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } })).json.access_token;
  console.log(`cleanup: admin deletes the throwaway customer -> ${(await call('DELETE', `/users/${reg.json.id}`, { token: admin })).status}`);
})().catch((e) => { console.log(`SCRIPT ERROR: ${e.message}`); process.exitCode = 1; });
