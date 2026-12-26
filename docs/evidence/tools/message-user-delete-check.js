// Review round PLAN-R1, finding 17: can a throwaway customer who sent 1 contact message be deleted afterwards?
// Usage: node docs/evidence/tools/message-user-delete-check.js > docs/evidence/message-user-delete-check-output.txt
// One throwaway user, made and removed here. Leaves 1 contact message in the shared demo. No password or token is printed.
require('dotenv').config();
const crypto = require('crypto');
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
const show = (r) => `${r.status} ${r.text.replace(/eyJ[A-Za-z0-9_-]{10,}(\.[A-Za-z0-9_-]*)*/g, '<redacted-token>').slice(0, 160)}`;
(async () => {
  console.log(`# Delete a throwaway customer who sent 1 contact message\nTarget: ${API}\nDate: ${new Date().toISOString()}`);
  const own = `Qa9!${crypto.randomBytes(5).toString('hex')}Zx`;
  const marker = Date.now();
  const email = `qa-verify-${marker}-msg@example.com`;
  const reg = await call('POST', '/users/register', { body: { first_name: 'Verify', last_name: 'Probemsg', email, password: own, dob: '1990-01-01' } });
  console.log(`register a throwaway customer -> ${reg.status}`);
  const token = (await call('POST', '/users/login', { body: { email, password: own } })).json.access_token;
  const msg = await call('POST', '/messages', { token, body: { subject: `Qa ${marker} check`, message: 'a'.repeat(50) } });
  console.log(`POST /messages as that customer (message of 50 characters) -> ${msg.status}; id present: ${Boolean(msg.json && msg.json.id)}`);
  const list = await call('GET', '/messages', { token });
  console.log(`GET /messages as that customer -> ${list.status}; rows: ${list.json && list.json.data ? list.json.data.length : 'n/a'}`);
  const admin = (await call('POST', '/users/login', { body: { email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD } })).json.access_token;
  const del = await call('DELETE', `/users/${reg.json.id}`, { token: admin });
  console.log(`admin deletes the throwaway customer -> ${show(del)}`);
  console.log(`login as the throwaway customer afterwards -> ${(await call('POST', '/users/login', { body: { email, password: own } })).status}`);
  if (msg.json && msg.json.id) console.log(`admin reads the message afterwards: GET /messages/{id} -> ${(await call('GET', `/messages/${msg.json.id}`, { token: admin })).status}`);
})().catch((e) => { console.log(`SCRIPT ERROR: ${e.message}`); process.exitCode = 1; });
