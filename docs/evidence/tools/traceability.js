// Builds the traceability matrix of task B10: requirement -> acceptance scenarios -> test cases -> automated tests -> status.
// Usage (Git Bash, from the project folder): node docs/evidence/tools/traceability.js [--run <file>] > docs/13-traceability.md
//   --run <file>  the Playwright JSON result file to take the status from; default: the run-*.json of docs/evidence/runs that started last
// Sources: docs/01-srs.md, docs/09-acceptance/*.feature, docs/10-test-cases.csv, the titles of `playwright test --list`
// (listing only: no test runs, no network) and docs/evidence/runs/run-*.json. This script reads no .env; the Playwright
// configuration that the listing loads does.
// Prints Markdown to stdout and the problems to stderr.
// Exit code 1 when a P1 requirement has no scenario, no test case or no automated test; 2 when the tests cannot be listed.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..', '..', '..');
const docs = path.join(root, 'docs');
const read = (f) => fs.readFileSync(path.join(docs, f), 'utf8');
const stop = (text) => { console.error(text); process.exit(2); };
const REQ = /\b(?:FR-[A-Z]+|API|NFR)-\d{2}\b/g;

// ---- requirements, in the order of the SRS ----
const srs = read('01-srs.md');
const priority = {};
for (const line of srs.split('\n')) {
  const m = line.match(/^\| ((?:FR-[A-Z]+|API|NFR)-\d{2}) \|/);
  if (m && !priority[m[1]]) priority[m[1]] = (line.match(/\| (P[123]) \|/) || [, 'NFR'])[1];
}
const reqs = Object.keys(priority);
const srsVersion = (srs.split('\n')[0].match(/v\d+(?:\.\d+)*/) || ['version not found'])[0];

// ---- acceptance scenarios: tags of the lines above "Scenario:", plus the tags above its "Examples:" ----
const scenarios = []; // { file, name, tags }
const featureDir = path.join(docs, '09-acceptance');
const featureFiles = fs.readdirSync(featureDir).filter((f) => f.endsWith('.feature')).sort();
for (const file of featureFiles) {
  let tags = [];
  let cur = null;
  for (const raw of fs.readFileSync(path.join(featureDir, file), 'utf8').split('\n')) {
    const line = raw.trim();
    if (line.startsWith('@')) { tags.push(...line.split(/\s+/)); continue; }
    const m = line.match(/^Scenario(?: Outline)?:\s*(.+)$/);
    if (m) { cur = { file, name: m[1], tags }; scenarios.push(cur); tags = []; continue; }
    if (/^Examples:/.test(line) && cur) cur.tags.push(...tags);
    if (line && !line.startsWith('#')) tags = [];
  }
}

// ---- test cases ----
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
const table = parseCsv(read('10-test-cases.csv').replace(/^\uFEFF/, ''));
const col = (name) => { const i = table[0].indexOf(name); if (i < 0) stop(`docs/10-test-cases.csv has no column "${name}"`); return i; };
const [cId, cSrs] = [col('ID'), col('SRS ID')];
const cases = table.slice(1).filter((r) => r[cId]).map((r) => ({ id: r[cId], reqs: r[cSrs].split(',').map((s) => s.trim()).filter(Boolean) }));
const caseById = Object.fromEntries(cases.map((c) => [c.id, c]));

// ---- automated tests: the titles that Playwright lists (some titles are built in a loop, so the source is not parsed) ----
function specsOf(report) {
  const out = [];
  const walk = (suite) => {
    for (const spec of suite.specs || []) out.push(spec);
    for (const child of suite.suites || []) walk(child);
  };
  for (const suite of report.suites || []) walk(suite);
  return out;
}
const tcOf = (title) => (title.match(/^TC-[A-Z]+-\d{3}\b/) || [null])[0];
const childEnv = { ...process.env };
delete childEnv.PLAYWRIGHT_JSON_OUTPUT_NAME; // with one of these set, the list would go to a file and not to stdout
delete childEnv.PLAYWRIGHT_JSON_OUTPUT_FILE;
delete childEnv.PLAYWRIGHT_JSON_OUTPUT_DIR;
let listed;
try {
  const cli = path.join(root, 'node_modules', '@playwright', 'test', 'cli.js');
  const out = execFileSync(process.execPath, [cli, 'test', '--list', '--reporter=json'], { cwd: root, env: childEnv, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'] });
  listed = JSON.parse(out.slice(out.indexOf('{')));
} catch (e) {
  stop(`"playwright test --list --reporter=json" did not give a list: ${String(e.stderr || e.message).trim().split('\n')[0]}`);
}
if ((listed.errors || []).length) stop(`"playwright test --list" reports ${listed.errors.length} errors; the first: ${String(listed.errors[0].message).split('\n')[0]}`);
const tests = []; // 1 per listed test title outside the setup project
const noTcId = [];
for (const spec of specsOf(listed)) {
  const projects = spec.tests.map((t) => t.projectName);
  if (projects.every((p) => p === 'setup')) continue;
  const file = String(spec.file).replace(/\\/g, '/');
  const level = file.startsWith('api/') ? 'api' : 'ui';
  const tc = tcOf(spec.title);
  if (!tc) { noTcId.push(`(no test case ID) "${spec.title}" in tests/${file}`); continue; }
  tests.push({ tc, title: spec.title, file, level, projects, reqs: [...new Set(spec.title.match(REQ) || [])] });
}

// ---- status: the run file that started last ----
function readJson(file) {
  const buf = fs.readFileSync(file);
  const text = buf[0] === 0xff && buf[1] === 0xfe ? buf.toString('utf16le') : buf.toString('utf8'); // a file written by a PowerShell redirect is UTF-16
  return JSON.parse(text.replace(/^\uFEFF/, ''));
}
const runDir = path.join(docs, 'evidence', 'runs');
let run = null; // { file, report }
const runArg = process.argv.indexOf('--run');
if (runArg > 0) {
  const file = path.resolve(process.argv[runArg + 1] || '');
  try { run = { file, report: readJson(file) }; } catch (e) { stop(`--run: cannot read ${file}: ${e.message}`); }
} else if (fs.existsSync(runDir)) {
  for (const name of fs.readdirSync(runDir).filter((f) => /^run-.*\.json$/.test(f))) {
    const file = path.join(runDir, name);
    let report;
    try { report = readJson(file); } catch (e) { console.error(`skipped ${name}: not JSON (${e.message})`); continue; }
    const started = Date.parse((report.stats || {}).startTime) || fs.statSync(file).mtimeMs;
    if (!run || started > run.started) run = { file, report, started };
  }
}
const RANK = ['Fail', 'Flaky', 'Skipped', 'Not run', 'Known defect', 'Pass']; // the first one found is the status of the whole
const worst = (list) => RANK.find((s) => list.includes(s));
const statusOf = (t) => {
  if (t.status === 'unexpected') return 'Fail';
  if (t.status === 'flaky') return 'Flaky';
  if (t.status === 'skipped') return 'Skipped';
  if (t.status === 'expected') return t.expectedStatus === 'failed' ? 'Known defect' : t.expectedStatus === 'skipped' ? 'Skipped' : 'Pass';
  return 'Not run';
};
const results = {}; // test case ID -> the status in each project of the run file
const runProjects = new Set();
if (run) {
  for (const spec of specsOf(run.report)) {
    const tc = tcOf(spec.title);
    for (const t of spec.tests || []) {
      if (!tc || t.projectName === 'setup') continue;
      runProjects.add(t.projectName);
      (results[tc] = results[tc] || []).push(statusOf(t));
    }
  }
}
for (const t of tests) t.status = results[t.tc] ? worst(results[t.tc]) : 'Not run';
tests.sort((a, b) => (a.tc < b.tc ? -1 : a.tc > b.tc ? 1 : 0));

// ---- the row of each requirement ----
const short = (ids) => (ids.length > 6 ? `${ids.slice(0, 6).join(', ')} +${ids.length - 6}` : ids.join(', '));
const automatedIds = new Set(tests.map((t) => t.tc));
const rows = reqs.map((id) => {
  const sc = scenarios.filter((s) => s.tags.includes('@' + id));
  const tcs = cases.filter((c) => c.reqs.includes(id));
  const auto = tests.filter((t) => t.reqs.includes(id));
  let status = 'Not automated';
  let detail = '';
  if (auto.length && !run) status = 'Not run';
  else if (auto.length) {
    status = worst(auto.map((t) => t.status));
    if (status !== 'Pass') detail = ` (${short(auto.filter((t) => t.status === status).map((t) => t.tc))})`;
  }
  return { id, priority: priority[id], sc, tcs, tcsAutomated: tcs.filter((c) => automatedIds.has(c.id)).map((c) => c.id), auto, status, detail };
});

// ---- the lists ----
const p1 = rows.filter((r) => r.priority === 'P1');
const p1NoScenario = p1.filter((r) => !r.sc.length).map((r) => r.id);
const p1NoCase = p1.filter((r) => !r.tcs.length).map((r) => r.id);
const p1NoTest = p1.filter((r) => !r.auto.length).map((r) => r.id);
const p1Full = p1.filter((r) => r.sc.length && r.tcs.length && r.auto.length).length;
const notInCsv = [...noTcId, ...tests.filter((t) => !caseById[t.tc]).map((t) => `${t.tc} "${t.title}" in tests/${t.file}`)];
const notInSrs = tests.filter((t) => !t.reqs.length || t.reqs.some((r) => !priority[r]))
  .map((t) => `${t.tc} in tests/${t.file}: ${t.reqs.length ? t.reqs.filter((r) => !priority[r]).join(', ') : 'no requirement ID in the title'}`);
const otherIds = tests.filter((t) => caseById[t.tc] && [...t.reqs].sort().join() !== [...caseById[t.tc].reqs].sort().join())
  .map((t) => `${t.tc}: the title cites ${t.reqs.join(', ') || 'no requirement'}; the CSV has ${caseById[t.tc].reqs.join(', ')}`);
const twice = tests.map((t) => t.tc).filter((tc, i, all) => all.indexOf(tc) !== i);

// ---- output ----
const out = [];
const say = (line = '') => out.push(line);
const list = (title, items) => { say(`**${title}**: ${items.length ? items.length : 'none'}`); say(); if (items.length) { for (const i of items) say(`- ${i}`); say(); } };
const percent = (n, of) => (of ? Math.floor((n / of) * 1000) / 10 : 0);
const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
const rel = (f) => path.relative(root, f).replace(/\\/g, '/');
const stats = run ? run.report.stats || {} : {};

say('# Toolshop: traceability matrix v1.0');
say();
say('## Change history');
say();
say('| Version | Date | Change | Source |');
say('| ----- | ----- | ----- | ----- |');
say(`| 1.0 | ${today} | Generated by \`node docs/evidence/tools/traceability.js\`; not edited by hand | Task B10, \`docs/prompts/20-traceability.md\` |`);
say();
say('## 1. Sources');
say();
say('| Link of the chain | Source | Found |');
say('| ----- | ----- | ----- |');
say(`| Requirement | \`docs/01-srs.md\` ${srsVersion} | ${reqs.length} requirements |`);
say(`| Acceptance scenario | \`docs/09-acceptance/*.feature\`, the tag \`@<requirement ID>\` of a scenario | ${scenarios.length} scenarios in ${featureFiles.length} files |`);
say(`| Test case | \`docs/10-test-cases.csv\`, column "SRS ID" | ${cases.length} test cases |`);
say(`| Automated test | The titles listed by \`npx playwright test --list\`: a title starts with its test case ID and cites its requirement IDs | ${tests.length} tests (${tests.filter((t) => t.level === 'api').length} api, ${tests.filter((t) => t.level === 'ui').length} ui) |`);
say(`| Status | ${run ? `\`${rel(run.file)}\`, started ${stats.startTime || 'at an unknown time'}, projects ${[...runProjects].sort().join(', ') || 'none'}` : 'No result file `docs/evidence/runs/run-*.json`'} | ${run ? `Results (1 per test and project, setup included): ${stats.expected || 0} expected, ${stats.unexpected || 0} unexpected, ${stats.flaky || 0} flaky, ${stats.skipped || 0} skipped` : 'Every automated test is "Not run"'} |`);
say();
say('Status of a test: the worst result over the projects (browsers) of the result file. "Known defect": the test failed as predicted by its tag `@known-defect` (a possible defect of SRS 7.1). "Not run": the result file has no result for the test.');
say('Status of a requirement: "Fail" if a test of it failed against the prediction; otherwise "Flaky", "Skipped" or "Not run" if a test of it has that status; otherwise "Known defect" if a test of it failed as predicted; "Pass" if all its tests passed; "Not automated" if no listed test cites it. The test cases behind a status other than "Pass" are named in brackets.');
say();
say('## 2. Summary');
say();
say('| Priority | Requirements | With a scenario | With a test case | With an automated test | Pass | Known defect | Fail | Flaky or skipped | Not run | Not automated |');
say('| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |');
for (const p of ['P1', 'P2', 'P3', 'NFR', 'All']) {
  const g = rows.filter((r) => p === 'All' || r.priority === p);
  const n = (f) => g.filter(f).length;
  const is = (...s) => n((r) => s.includes(r.status));
  say(`| ${p} | ${g.length} | ${n((r) => r.sc.length)} | ${n((r) => r.tcs.length)} | ${n((r) => r.auto.length)} | ${is('Pass')} | ${is('Known defect')} | ${is('Fail')} | ${is('Flaky', 'Skipped')} | ${is('Not run')} | ${is('Not automated')} |`);
}
say();
say(`P1 requirements with a scenario, a test case and an automated test: ${p1Full} of ${p1.length} (${percent(p1Full, p1.length)} percent)`);
say();
say('## 3. Matrix');
say();
say('"Test cases": the number of cases of the requirement in the CSV, then the cases that have a listed automated test. "Automated tests": the listed tests that cite the requirement ID in their title.');
say();
say('| Requirement | Priority | Acceptance scenarios | Test cases | Automated tests | Status |');
say('| ----- | ----- | ----- | ----- | ----- | ----- |');
for (const r of rows) {
  const files = [...new Set(r.sc.map((s) => s.file))];
  say(`| ${r.id} | ${r.priority} | ${r.sc.length}${files.length ? ` (${files.join(', ')})` : ''} | ${r.tcs.length}; automated: ${r.tcsAutomated.length ? `${r.tcsAutomated.length} (${short(r.tcsAutomated)})` : '0'} | ${r.auto.map((t) => `${t.tc} (${t.level})`).join(', ') || '-'} | ${r.status}${r.detail} |`);
}
say();
say('## 4. Checks');
say();
list('P1 requirements without an acceptance scenario', p1NoScenario);
list('P1 requirements without a test case', p1NoCase);
list('P1 requirements without an automated test', p1NoTest);
list('Automated tests whose test case ID is not in the CSV', notInCsv);
list('Automated tests that cite a requirement ID not in the SRS', notInSrs);
list('Automated tests whose title cites other requirement IDs than their test case in the CSV', otherIds);
list('Test case IDs that start more than 1 automated test', [...new Set(twice)]);
process.stdout.write(out.join('\n').trimEnd() + '\n');

const gaps = [['no acceptance scenario', p1NoScenario], ['no test case', p1NoCase], ['no automated test', p1NoTest]].filter(([, ids]) => ids.length);
for (const [what, ids] of gaps) console.error(`P1 requirements with ${what}: ${ids.join(', ')}`);
process.exitCode = gaps.length ? 1 : 0;
