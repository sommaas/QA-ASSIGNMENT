// Builds the table of ALL endpoints for docs/02-architecture.md from the saved OpenAPI spec,
// so no endpoint, method, auth flag or status code is typed by hand.
// Usage: node docs/evidence/tools/endpoint-table.js            -> Markdown table on stdout
//        node docs/evidence/tools/endpoint-table.js --write    -> puts the table into docs/02-architecture.md between the markers
//        node docs/evidence/tools/endpoint-table.js --check    -> lists SRS IDs in the mapping that are not in docs/01-srs.md
const fs = require('fs');
const path = require('path');
const spec = require('../openapi.json');

// SRS IDs per operation. This mapping is kept by hand (reviewed against SRS v1.3 in round DESIGN-R1); only method, path, tag,
// auth flag and status codes come from the spec. Order matters: the first matching rule wins. '' means "no requirement asks for this".
// An endpoint cites a requirement only when that requirement's criteria need the call: screen-only rules (no request sent) are not cited.
const rules = [
  [/^POST \/users\/register$/, 'FR-AUTH-01, FR-AUTH-03..07, API-03'],
  [/^POST \/users\/login$/, 'FR-AUTH-08, FR-AUTH-09, FR-AUTH-11, FR-AUTH-15, FR-AUTH-16, API-01, API-02'],
  [/^POST \/users\/forgot-password$/, 'FR-AUTH-13, NFR-07'],
  [/^POST \/users\/change-password$/, 'FR-ACC-04, FR-ACC-05'],
  [/^GET \/users\/me$/, 'FR-ACC-02, API-04'],
  [/^GET \/users\/logout$/, 'FR-AUTH-12, API-07'],
  [/^GET \/users\/refresh$/, 'API-06, FR-AUTH-17, NFR-05'],
  [/^(GET|QUERY) \/users\/search$/, 'FR-ADM-06'],
  [/^GET \/users$/, 'FR-ADM-06, FR-ADM-10, API-05'],
  [/^GET \/users\/\{userId\}$/, 'API-15, NFR-06'],
  [/^PUT \/users\/\{userId\}$/, 'FR-ACC-03, API-15'],
  [/^PATCH \/users\/\{userId\}$/, 'FR-ADM-10, FR-AUTH-11, FR-AUTH-16, API-15'],
  [/^DELETE \/users\/\{userId\}$/, 'FR-ADM-10, API-15, API-20'],
  [/^POST \/totp\//, ''],
  [/^(GET|QUERY) \/products\/search$/, 'FR-CAT-03, FR-CAT-04, FR-CAT-05, API-09'],
  [/^(GET|QUERY) \/products$/, 'FR-CAT-01, FR-CAT-02, FR-CAT-06..11, FR-CAT-14, FR-CAT-15, API-08, API-09, NFR-01'],
  [/^GET \/products\/\{productId\}\/related$/, 'FR-PROD-03'],
  [/^GET \/products\/\{productId\}\/specs/, ''],
  [/^(POST|PUT|DELETE) \/products\/\{productId\}\/specs/, ''],
  [/^GET \/product-specs\/names$/, ''],
  [/^GET \/products\/\{productId\}$/, 'FR-PROD-01, FR-PROD-04, FR-PROD-07, API-10'],
  [/^DELETE \/products\/\{productId\}$/, 'FR-ADM-04, API-20'],
  [/^(POST|PUT|PATCH) \/products/, 'FR-ADM-04, API-22'],
  [/^(GET|QUERY) \/categories\/tree$/, 'FR-CAT-08, FR-CAT-12'],
  [/^GET \/categories\/tree\//, ''],
  [/^(GET|QUERY) \/categories\/search$/, ''],
  [/^GET \/categories$/, 'FR-ADM-04, FR-ADM-09'],
  [/^DELETE \/categories\/\{categoryId\}$/, 'FR-ADM-09, API-20'],
  [/^(POST|PUT|PATCH) \/categories/, 'FR-ADM-09, API-22'],
  [/^(GET|QUERY) \/brands\/search$/, ''],
  [/^GET \/brands$/, 'FR-CAT-09, FR-ADM-03'],
  [/^DELETE \/brands\/\{brandId\}$/, 'FR-ADM-03, API-20'],
  [/^(POST|PUT|PATCH) \/brands/, 'FR-ADM-03, API-22'],
  [/^GET \/brands/, 'FR-ADM-03'],
  [/^GET \/images$/, 'FR-ADM-04'],
  [/^POST \/carts$/, 'FR-CART-01, API-11'],
  [/^POST \/carts\/\{id\}$/, 'FR-CART-01, FR-CART-02, API-11, API-12'],
  [/^GET \/carts\/\{cartId\}$/, 'FR-CART-03, FR-CART-07, API-11'],
  [/^PUT \/carts\/\{cartId\}\/product\/quantity$/, 'FR-CART-04, FR-CART-05, API-11, API-12'],
  [/^DELETE \/carts\/\{cartId\}\/product\/\{productId\}$/, 'FR-CART-06, API-11'],
  [/^DELETE \/carts\/\{cartId\}$/, 'API-11'],
  [/^POST \/payment\/check$/, 'FR-CHK-07, FR-CHK-08, API-19'],
  [/^GET \/postcode-lookup$/, 'FR-CHK-04, API-13'],
  [/^POST \/invoices\/guest$/, 'API-21'],
  [/^POST \/invoices$/, 'FR-CHK-09, FR-CHK-10, API-13'],
  [/^(GET|QUERY) \/invoices\/search$/, ''],
  [/^GET \/invoices$/, 'FR-ACC-07, FR-ADM-02, API-04, API-14'],
  [/^GET \/invoices\/\{invoice_number\}\/download-pdf/, 'FR-ACC-09, API-14'],
  [/^PUT \/invoices\/\{invoiceId\}\/status$/, 'FR-ADM-05, API-22'],
  [/^GET \/invoices\/\{invoiceId\}$/, 'FR-ACC-08, API-14, NFR-06'],
  [/^(PUT|PATCH) \/invoices\/\{invoiceId\}$/, ''],
  [/^GET \/favorites$/, 'FR-ACC-06, API-04, API-16'],
  [/^POST \/favorites$/, 'FR-PROD-05, FR-PROD-06, API-04, API-16'],
  [/^GET \/favorites\//, 'API-16, NFR-06'],
  [/^DELETE \/favorites\//, 'FR-ACC-06, API-16, NFR-06'],
  [/^POST \/messages\/\{messageId\}\/attach-file$/, 'FR-CON-06'],
  [/^POST \/messages\/\{messageId\}\/reply$/, 'FR-ADM-07, FR-ACC-10, API-22'],
  [/^PUT \/messages\/\{messageId\}\/status$/, 'API-22'],
  [/^POST \/messages$/, 'FR-CON-01, FR-CON-03, FR-CON-04, API-17'],
  [/^GET \/messages/, 'FR-ACC-10, FR-ADM-07, FR-CON-05, API-04, API-17'],
  [/^GET \/reports\//, 'FR-ADM-08, API-05'],
  [/^GET \/sales-stream$/, ''],
];

const ops = [];
for (const [p, methods] of Object.entries(spec.paths)) {
  for (const [m, o] of Object.entries(methods)) {
    if (!o || typeof o !== 'object' || !o.responses) continue;
    const key = `${m.toUpperCase()} ${p}`;
    const rule = rules.find(([re]) => re.test(key));
    ops.push({ method: m.toUpperCase(), path: p, tag: (o.tags || [''])[0], auth: !!(o.security && o.security.length), codes: Object.keys(o.responses).join(' '), srs: rule ? rule[1] : '?', summary: (o.summary || '').trim() });
  }
}

if (process.argv.includes('--check')) {
  const srs = fs.readFileSync(path.join(__dirname, '..', '..', '01-srs.md'), 'utf8');
  const known = new Set([...srs.matchAll(/^\| ((?:FR-[A-Z]+|API|NFR)-\d+) \|/gm)].map((x) => x[1]));
  const expand = (s) => s.split(',').map((x) => x.trim()).filter(Boolean).flatMap((x) => { const r = x.match(/^(.*-)(\d+)\.\.(\d+)$/); if (!r) return [x]; const out = []; for (let i = +r[2]; i <= +r[3]; i++) out.push(r[1] + String(i).padStart(2, '0')); return out; });
  const used = new Set(ops.flatMap((o) => expand(o.srs)));
  console.log('operations:', ops.length, '| unmapped (?):', ops.filter((o) => o.srs === '?').map((o) => `${o.method} ${o.path}`));
  console.log('IDs in the mapping that are not in the SRS:', [...used].filter((x) => !known.has(x)));
  console.log('operations with no requirement:', ops.filter((o) => o.srs === '').length);
  console.log('with auth in spec:', ops.filter((o) => o.auth).length, '| without:', ops.filter((o) => !o.auth).length);
  const byTag = {}; for (const o of ops) byTag[o.tag] = (byTag[o.tag] || 0) + 1; console.log('by tag:', JSON.stringify(byTag));
} else {
  const lines = [];
  const emit = (l) => lines.push(l);
  emit('| # | Method | Path | Tag | Token needed (spec) | Status codes (spec) | SRS IDs |');
  emit('| - | ----- | ----- | ----- | ----- | ----- | ----- |');
  ops.forEach((o, i) => emit(`| ${i + 1} | ${o.method} | \`${o.path}\` | ${o.tag} | ${o.auth ? 'Yes' : 'No'} | ${o.codes} | ${o.srs || '— (none)'} |`));
  if (process.argv.includes('--write')) {
    const doc = path.join(__dirname, '..', '..', '02-architecture.md');
    const text = fs.readFileSync(doc, 'utf8');
    const re = /(<!-- ENDPOINT-TABLE:START -->)[\s\S]*?(<!-- ENDPOINT-TABLE:END -->)/;
    if (!re.test(text)) throw new Error('markers not found in 02-architecture.md');
    fs.writeFileSync(doc, text.replace(re, `$1\n${lines.join('\n')}\n$2`));
    console.log(`wrote ${ops.length} rows to docs/02-architecture.md`);
  } else console.log(lines.join('\n'));
}
