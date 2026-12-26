// Checks the chain SRS -> acceptance scenarios -> test cases. Reads files only, no network.
// It measures the entry criteria E1 and E2 of docs/07-qa-strategy.md and validates
// docs/10-test-cases.csv.
// Usage: node docs/evidence/tools/trace-check.js [--counts] [--plan]
//   --counts  the test cases of every requirement
//   --plan    the numbers of docs/08-test-plan.md sections 5 and 6.1: cases per area and level, build waves, data left in the demo
// Exit code 1 when a check fails.
const fs = require('fs');
const path = require('path');

const docs = path.join(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(docs, f), 'utf8');
const srs = read('01-srs.md');
const strategy = read('07-qa-strategy.md');
const problems = [];

// ---- SRS: requirements, priorities, possible defects ----
const priority = {};
const reqLine = {};
for (const line of srs.split('\n')) {
  const m = line.match(/^\| ((?:FR-[A-Z]+|API|NFR)-\d{2}) \|/);
  if (m) { priority[m[1]] = (line.match(/\| (P[123]) \|/) || [, 'NFR'])[1]; reqLine[m[1]] = line; }
}
const possibleDefects = [...srs.matchAll(/^\| (D\d+) \|.*$/gm)].filter((m) => /possible defect/i.test(m[0])).map((m) => m[1]);
const section = (text, from, to) => text.slice(text.indexOf(from), to ? text.indexOf(to) : undefined);

// ---- E1: no <TBD in sections 2 to 5; every [verify] of a P1 requirement is named by an open question or is out of scope ----
const body = section(srs, '\n## 2. ', '\n## 6. ');
const tbd = (body.match(/<TBD/g) || []).length;
if (tbd) problems.push(`E1: ${tbd} "<TBD" markers in SRS sections 2 to 5`);
const openQuestions = section(srs, '### 6.2', '\n## 7. ');
const outOfScope = section(strategy, '### 2.2', '\n## 3. ');
const p1Verify = Object.keys(priority).filter((id) => priority[id] === 'P1' && /\[verify/.test(reqLine[id]));
const unnamed = p1Verify.filter((id) => !new RegExp(`\\b${id}\\b`).test(openQuestions) && !new RegExp(`\\b${id}\\b`).test(outOfScope));
if (unnamed.length) problems.push(`E1: [verify] in a P1 requirement that no open question (SRS 6.2) and no out-of-scope row (strategy 2.2) names: ${unnamed.join(', ')}`);

// ---- scenarios of the feature files ----
const scenarios = {}; // "file: name" -> tags
const dir = path.join(docs, '09-acceptance');
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.feature'))) {
  let tags = [];
  let cur = null;
  for (const raw of fs.readFileSync(path.join(dir, file), 'utf8').split('\n')) {
    const line = raw.trim();
    if (line.startsWith('@')) { tags = line.split(/\s+/); continue; }
    const m = line.match(/^Scenario(?: Outline)?:\s*(.+)$/);
    if (m) { cur = `${file}: ${m[1]}`; scenarios[cur] = [...tags]; tags = []; continue; }
    if (/^Examples:/.test(line) && cur) { scenarios[cur].push(...tags); tags = []; }
  }
}

// ---- CSV ----
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (ch === '"') quoted = false; else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(field); field = ''; } else if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; } else if (ch !== '\r') field += ch;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}
const HEAD = ['ID', 'SRS ID', 'Title', 'Preconditions', 'Steps', 'Test data', 'Expected result', 'Priority', 'Type', 'Technique', 'Level', 'Automated', 'Scenario', 'Known defect', 'Data left', 'Shown to fail', 'Result'];
const AREAS = ['AUTH', 'CAT', 'PROD', 'CART', 'CHK', 'ACC', 'CON', 'ADM'];
const rank = { P1: 1, P2: 2, P3: 3, NFR: 9 };
const table = parseCsv(read('10-test-cases.csv'));
if (table[0].join('|') !== HEAD.join('|')) problems.push(`CSV: the header is not ${HEAD.join(',')}`);
const cases = table.slice(1).map((r) => Object.fromEntries(HEAD.map((h, i) => [h, r[i] === undefined ? '' : r[i]])));
const banned = /\b(fast|easy|properly|correctly|user-friendly|appropriate|should work)\b/i;
const seenId = new Set();
const seenBody = new Map();
const byReq = {};
for (const c of cases) {
  const at = c.ID || '(no ID)';
  if (table[cases.indexOf(c) + 1].length !== HEAD.length) problems.push(`${at}: ${table[cases.indexOf(c) + 1].length} fields, ${HEAD.length} expected`);
  const m = c.ID.match(/^TC-([A-Z]+)-(\d{3})$/);
  if (!m || !AREAS.includes(m[1])) problems.push(`${at}: the ID is not TC-<AREA>-nnn`);
  if (seenId.has(c.ID)) problems.push(`${at}: the ID is used twice`);
  seenId.add(c.ID);
  const ids = c['SRS ID'].split(', ');
  for (const id of ids) {
    if (!priority[id]) problems.push(`${at}: ${id} is not in the SRS`);
    (byReq[id] = byReq[id] || []).push(c);
  }
  const top = ids.map((i) => priority[i] || 'NFR').sort((a, b) => rank[a] - rank[b])[0];
  if (c.Priority !== top) problems.push(`${at}: the priority is ${c.Priority}, the SRS gives ${top}`);
  if (!['Positive', 'Negative', 'Boundary'].includes(c.Type)) problems.push(`${at}: type "${c.Type}"`);
  if (!['EP', 'BVA', 'DT', 'ST', 'Scenario'].includes(c.Technique)) problems.push(`${at}: technique "${c.Technique}"`);
  if (!['UI', 'API'].includes(c.Level)) problems.push(`${at}: level "${c.Level}"`);
  for (const h of ['Title', 'Preconditions', 'Steps', 'Test data', 'Expected result', 'Automated', 'Scenario']) if (!c[h].trim()) problems.push(`${at}: "${h}" is empty`);
  if (banned.test(c['Expected result'])) problems.push(`${at}: banned word in the expected result`);
  if (/\b(an invalid value|a valid value|some |etc\.)/i.test(c['Test data'])) problems.push(`${at}: the test data is not concrete`);
  // a case names 1 scenario or several, separated by " | "; each must exist and carry an SRS ID of the case
  const named = c.Scenario.split(' | ');
  for (const s of named) {
    if (!(s in scenarios)) problems.push(`${at}: no scenario "${s}"`);
    else if (!ids.some((id) => scenarios[s].includes('@' + id))) problems.push(`${at}: the scenario "${s}" has none of the tags ${ids.join(', ')}`);
  }
  if (c['Known defect'] && !named.some((s) => (scenarios[s] || []).includes('@' + c['Known defect']))) problems.push(`${at}: no scenario of the case has the tag @${c['Known defect']}`);
  if (!/^(None|Shared order|Shared message|\d+ (order|message|user)s?)(, \d+ (order|message|user)s?)*$/.test(c['Data left'])) problems.push(`${at}: "Data left" is "${c['Data left']}"`);
  if (c['Known defect'] && !possibleDefects.includes(c['Known defect'])) problems.push(`${at}: ${c['Known defect']} is not a possible defect in SRS 7.1`);
  if ((c.Automated === 'Manual') !== (top === 'P3' || /^(NFR-11|NFR-15)$/.test(c['SRS ID']))) problems.push(`${at}: "Automated" is ${c.Automated} for a ${top} case`);
  const key = [c.Level, c.Steps, c['Test data'], c['Expected result']].join('|');
  if (seenBody.has(key)) problems.push(`${at}: same steps, data and expected result as ${seenBody.get(key)}`);
  seenBody.set(key, c.ID);
  if (/eyJ[A-Za-z0-9_-]{10,}\./.test(Object.values(c).join(' '))) problems.push(`${at}: looks like a token`);
}

// ---- E2 and coverage ----
const ids = Object.keys(priority);
const without = (p) => ids.filter((id) => priority[id] === p && !byReq[id]);
if (without('P1').length) problems.push(`E2: P1 requirements with no test case: ${without('P1').join(', ')}`);
for (const p of ['P2', 'P3', 'NFR']) if (without(p).length) problems.push(`${p} requirements with no test case: ${without(p).join(', ')}`);
const usedScenarios = new Set(cases.flatMap((c) => c.Scenario.split(' | ')));
const unused = Object.keys(scenarios).filter((s) => !usedScenarios.has(s));
const defectsCovered = new Set(cases.map((c) => c['Known defect']).filter(Boolean));
const noCase = possibleDefects.filter((d) => !defectsCovered.has(d));
if (noCase.length) problems.push(`possible defects with no test case: ${noCase.join(', ')}`);
for (const t of ['EP', 'BVA', 'DT', 'ST']) if (!cases.some((c) => c.Technique === t)) problems.push(`no test case uses the technique ${t}`);

const tally = (h) => Object.entries(cases.reduce((a, c) => { a[c[h]] = (a[c[h]] || 0) + 1; return a; }, {})).map(([k, v]) => `${k} ${v}`).join(', ');
console.log(`E1: "<TBD" in SRS sections 2 to 5: ${tbd}; P1 requirements with [verify]: ${p1Verify.join(', ') || 'none'}; not named by a question or an out-of-scope row: ${unnamed.join(', ') || 'none'}`);
console.log(`E2: P1 requirements with at least 1 test case: ${ids.filter((id) => priority[id] === 'P1' && byReq[id]).length} of ${ids.filter((id) => priority[id] === 'P1').length}`);
console.log(`Test cases: ${cases.length}. Priority: ${tally('Priority')}. Type: ${tally('Type')}. Technique: ${tally('Technique')}. Level: ${tally('Level')}`);
console.log(`Automated column: ${tally('Automated')}. Known-defect cases: ${cases.filter((c) => c['Known defect']).length}, covering ${defectsCovered.size} of ${possibleDefects.length} possible defects`);
console.log(`Requirements with a test case: ${ids.filter((id) => byReq[id]).length} of ${ids.length}. Scenarios with no test case (${unused.length}): ${unused.join('; ') || 'none'}`);
if (process.argv.includes('--plan')) {
  // wave 1: cases of a P1 requirement, and known-defect cases whose D-number a P1 risk of the strategy cites
  const p1Defects = new Set(strategy.split('\n').filter((l) => /^\| R-\d+ \|/.test(l) && l.split('|').length === 10 && /\| P1 \|\s*$/.test(l)).flatMap((l) => l.match(/\bD\d+\b/g) || []));
  const wave = (c) => (c.Automated === 'Manual' ? 'manual' : c.Priority === 'P1' || p1Defects.has(c['Known defect']) ? 1 : 2);
  const n = (list, f) => list.filter(f).length;
  console.log('\n| Area | Level | Cases to automate | Wave 1 | Wave 2 | Of these P1 | Known defect | Manual checks |');
  console.log('| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |');
  const line = (label, level, list) => console.log(`| ${label} | ${level} | ${n(list, (c) => wave(c) !== 'manual')} | ${n(list, (c) => wave(c) === 1)} | ${n(list, (c) => wave(c) === 2)} | ${n(list, (c) => wave(c) !== 'manual' && c.Priority === 'P1')} | ${n(list, (c) => wave(c) !== 'manual' && c['Known defect'])} | ${n(list, (c) => wave(c) === 'manual')} |`);
  for (const a of AREAS) for (const l of ['API', 'UI']) line(a, l, cases.filter((c) => c.ID.startsWith(`TC-${a}-`) && c.Level === l));
  for (const l of ['API', 'UI']) line('**All**', l, cases.filter((c) => c.Level === l));
  line('**All**', 'Both', cases);
  const sum = (list, unit) => list.reduce((a, c) => a + (c['Data left'].match(new RegExp('(\\d+) ' + unit)) || [0, 0])[1] * 1, 0);
  for (const [label, list] of [['Wave 1', cases.filter((c) => wave(c) === 1)], ['Wave 2', cases.filter((c) => wave(c) === 2)], ['Manual checks', cases.filter((c) => wave(c) === 'manual')]]) {
    console.log(`${label}: leaves ${sum(list, 'order')} orders, ${sum(list, 'message')} messages, ${sum(list, 'user')} users; cases that use a shared order: ${n(list, (c) => /Shared order/.test(c['Data left']))}, a shared message: ${n(list, (c) => /Shared message/.test(c['Data left']))}`);
  }
  console.log(`Known-defect D-numbers under a P1 risk: ${[...p1Defects].length}; possible defects with a case in wave 1: ${new Set(cases.filter((c) => wave(c) === 1 && c['Known defect']).map((c) => c['Known defect'])).size}, in wave 2: ${new Set(cases.filter((c) => wave(c) === 2 && c['Known defect']).map((c) => c['Known defect'])).size}, manual: ${new Set(cases.filter((c) => wave(c) === 'manual' && c['Known defect']).map((c) => c['Known defect'])).size}`);
}
if (process.argv.includes('--counts')) {
  console.log('\n| SRS ID | Priority | Test cases |');
  console.log('| ----- | ----- | ----- |');
  for (const id of ids) console.log(`| ${id} | ${priority[id]} | ${(byReq[id] || []).map((c) => c.ID).join(', ')} |`);
}
console.log(problems.length ? `PROBLEMS (${problems.length}):\n- ${problems.join('\n- ')}` : 'All checks passed.');
process.exit(problems.length ? 1 : 0);
