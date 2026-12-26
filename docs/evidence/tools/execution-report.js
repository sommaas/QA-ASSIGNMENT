// Turns 1 to N result files of the Playwright `json` reporter into the Markdown tables of
// docs/11-execution-report.md (task B8): runs, result per SRS ID, tests that did not pass, flaky tests.
//
// Usage: node docs/evidence/tools/execution-report.js docs/evidence/runs/run-1.json [run-2.json] [run-3.json]
//
// It reads only the files named on the command line and docs/01-srs.md (for the priorities).
// It does not read .env or any environment variable. No dependency beyond Node.
const fs = require('fs');
const path = require('path');

const SRS_FILE = path.resolve(__dirname, '..', '..', '01-srs.md');
const AREAS = ['AUTH', 'CAT', 'PROD', 'CART', 'CHK', 'ACC', 'CON', 'ADM']; // order of the SRS
const REQ_ID = /^(?:FR-[A-Z]+-\d+|API-\d+|NFR-\d+)$/;
const TC_ID = /^TC-[A-Z]+-\d+$/;
const JWT = /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]*/g;
const ANSI = /\u001b\[[0-9;?]*[A-Za-z]/g;
const ABSENT = 'not in the run file';
const FAILED = new Set(['failed', 'unexpected pass']);
const RAN = new Set(['passed', 'failed', 'unexpected pass', 'known defect', 'flaky']);

// ---------- reading ----------

/** The outcome of 1 test in 1 project in 1 run, from the fields `status` and `expectedStatus` of the reporter. */
function outcomeOf(test) {
  const results = test.results || [];
  const last = results[results.length - 1];
  if (test.status === 'expected') return test.expectedStatus === 'failed' ? 'known defect' : 'passed';
  if (test.status === 'unexpected') return test.expectedStatus === 'failed' && last && last.status === 'passed' ? 'unexpected pass' : 'failed';
  if (test.status === 'flaky') return 'flaky';
  return test.expectedStatus === 'skipped' ? 'skipped' : 'not run'; // "not run": no result, interrupted, or a dependency failed
}

function parseTitle(title) {
  const tokens = title.split(/\s+/).filter(Boolean);
  return {
    tc: TC_ID.test(tokens[0] || '') ? tokens[0] : '',
    reqs: [...new Set(tokens.filter((t) => REQ_ID.test(t)))],
  };
}

/** Removes colour codes and tokens, keeps 1 line of at most `max` characters, safe inside a table cell. */
function clean(text, max) {
  let s = String(text == null ? '' : text).replace(ANSI, '').replace(JWT, '<token>').replace(/\s+/g, ' ').trim();
  if (max && s.length > max) s = s.slice(0, max);
  return s.replace(/\|/g, '\\|');
}

function firstLine(message) {
  const line = String(message || '').replace(ANSI, '').split(/\r?\n/).map((l) => l.trim()).find((l) => l.length > 0);
  return line || '';
}

function readRun(file) {
  const report = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!report || !Array.isArray(report.suites) || !report.stats) throw new Error(`${file} is not a result file of the Playwright json reporter (no "suites" or no "stats")`);
  const tests = [];
  const walk = (suite, fileName, titles) => {
    for (const spec of suite.specs || []) {
      for (const test of spec.tests || []) {
        const results = test.results || [];
        const annotations = [...(test.annotations || []), ...results.flatMap((r) => r.annotations || [])];
        const failure = results.map((r) => (r.error && r.error.message) || (r.errors && r.errors[0] && r.errors[0].message)).find(Boolean);
        const project = test.projectName || '(no project)';
        tests.push({
          key: [project, spec.file || fileName, ...titles, spec.title].join('\u0000'),
          title: spec.title,
          project,
          ...parseTitle(spec.title),
          outcome: outcomeOf(test),
          annotations,
          error: failure ? firstLine(failure) : '',
        });
      }
    }
    for (const child of suite.suites || []) walk(child, fileName, [...titles, child.title]);
  };
  for (const fileSuite of report.suites) walk(fileSuite, fileSuite.file || fileSuite.title, []);
  const projects = ((report.config && report.config.projects) || []).map((p) => p.name);
  return { file, tests, stats: report.stats, errors: report.errors || [], projects };
}

function readPriorities() {
  const priorities = new Map();
  let text;
  try { text = fs.readFileSync(SRS_FILE, 'utf8'); } catch { return null; }
  for (const line of text.split(/\r?\n/)) {
    const cells = line.split('|').map((c) => c.trim());
    if (cells.length < 4 || cells[0] !== '' || !REQ_ID.test(cells[1]) || priorities.has(cells[1])) continue;
    if (cells[1].startsWith('NFR-')) priorities.set(cells[1], 'NFR');
    else priorities.set(cells[1], /^P\d$/.test(cells[3]) ? cells[3] : '?');
  }
  return priorities;
}

// ---------- ordering ----------

function idSortKey(id) {
  let m = /^(?:FR|TC)-([A-Z]+)-(\d+)$/.exec(id);
  if (m) return [0, AREAS.includes(m[1]) ? AREAS.indexOf(m[1]) : AREAS.length, m[1], Number(m[2])];
  m = /^API-(\d+)$/.exec(id);
  if (m) return [1, 0, '', Number(m[1])];
  m = /^NFR-(\d+)$/.exec(id);
  if (m) return [2, 0, '', Number(m[1])];
  return [3, 0, id, 0];
}

function compareKeys(a, b) {
  for (let i = 0; i < a.length; i++) {
    if (a[i] < b[i]) return -1;
    if (a[i] > b[i]) return 1;
  }
  return 0;
}

const byId = (a, b) => compareKeys(idSortKey(a), idSortKey(b));

// ---------- tables ----------

function table(header, rows) {
  const line = (cells) => `| ${cells.join(' | ')} |`;
  return [line(header), line(header.map(() => '-----')), ...rows.map(line)].join('\n');
}

function count(outcomes) {
  const c = { total: outcomes.length, run: 0, passed: 0, failed: 0, known: 0, flaky: 0, skipped: 0, notRun: 0, absent: 0 };
  for (const o of outcomes) {
    if (RAN.has(o)) c.run++;
    if (o === 'passed') c.passed++;
    else if (FAILED.has(o)) c.failed++;
    else if (o === 'known defect') c.known++;
    else if (o === 'flaky') c.flaky++;
    else if (o === 'skipped') c.skipped++;
    else if (o === 'not run') c.notRun++;
    else c.absent++;
  }
  return c;
}

function main() {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error('Usage: node docs/evidence/tools/execution-report.js <run-1.json> [<run-2.json> ...]');
    process.exit(1);
  }
  let runs;
  try {
    runs = files.map(readRun);
  } catch (e) {
    console.error(`Cannot read the result files: ${e.message}`); // a missing or broken file must not give a report that looks complete
    process.exit(1);
  }
  const runNames = runs.map((_, i) => `Run ${i + 1}`);
  const priorities = readPriorities();
  if (!priorities) console.error(`Warning: ${SRS_FILE} was not read; the priorities are shown as "?".`);

  // 1 row per test (1 test case in 1 project), with 1 outcome per run.
  const all = new Map();
  const projectOrder = [];
  runs.forEach((run, i) => {
    for (const name of [...run.projects, ...run.tests.map((t) => t.project)]) if (!projectOrder.includes(name)) projectOrder.push(name);
    for (const t of run.tests) {
      if (!all.has(t.key)) all.set(t.key, { ...t, outcomes: runs.map(() => ABSENT), annotations: [], error: '' });
      const row = all.get(t.key);
      if (row.outcomes[i] !== ABSENT) console.error(`Warning: "${t.title}" [${t.project}] is twice in ${run.file}; the last one is used.`);
      row.outcomes[i] = t.outcome;
      row.annotations.push(...t.annotations);
      if (!row.error && t.error) row.error = t.error;
    }
  });
  const tests = [...all.values()].sort((a, b) => byId(a.tc || a.title, b.tc || b.title) || projectOrder.indexOf(a.project) - projectOrder.indexOf(b.project) || (a.title < b.title ? -1 : a.title > b.title ? 1 : 0));
  for (const t of tests) {
    t.unstable = t.outcomes.includes('flaky') || new Set(t.outcomes).size > 1;
    t.label = t.tc || clean(t.title, 80);
  }

  const out = [];

  // ----- 1. Runs -----
  out.push('### Runs', '', '1 test = 1 test case in 1 project. "Tests run" = passed + failed + known defect + flaky.', '');
  out.push(table(
    ['Run', 'File', 'Start (UTC)', 'Duration (seconds)', 'Tests in the file', 'Tests run', 'Passed', 'Failed (unexpected)', 'Known defect (failed as predicted)', 'Flaky (passed on retry)', 'Skipped', 'Not run'],
    runs.map((run, i) => {
      const c = count(run.tests.map((t) => t.outcome));
      const start = run.stats.startTime ? new Date(run.stats.startTime).toISOString().replace('T', ' ').replace(/\.\d+Z$/, '') : '?';
      const seconds = typeof run.stats.duration === 'number' ? Math.round(run.stats.duration / 1000) : '?';
      return [runNames[i], path.basename(run.file), start, seconds, c.total, c.run, c.passed, c.failed, c.known, c.flaky, c.skipped, c.notRun];
    }),
  ));
  out.push('');
  out.push(table(
    ['Run', 'Project', 'Tests in the file', 'Tests run', 'Passed', 'Failed (unexpected)', 'Known defect (failed as predicted)', 'Flaky (passed on retry)', 'Skipped', 'Not run'],
    runs.flatMap((run, i) => projectOrder.filter((p) => run.tests.some((t) => t.project === p)).map((p) => {
      const c = count(run.tests.filter((t) => t.project === p).map((t) => t.outcome));
      return [runNames[i], p, c.total, c.run, c.passed, c.failed, c.known, c.flaky, c.skipped, c.notRun];
    })),
  ));
  runs.forEach((run, i) => {
    // The reporter's own totals are a second count of the same tests: a difference means this script misread the file.
    const c = count(run.tests.map((t) => t.outcome));
    const mine = { expected: c.passed + c.known, unexpected: c.failed, flaky: c.flaky, skipped: c.skipped + c.notRun };
    const diff = Object.keys(mine).filter((k) => typeof run.stats[k] === 'number' && run.stats[k] !== mine[k]);
    if (diff.length) out.push('', `**[verify]** ${runNames[i]}: the counts above differ from the "stats" of the file for ${diff.map((k) => `${k} (file ${run.stats[k]}, table ${mine[k]})`).join(', ')}.`);
    if (run.errors.length) out.push('', `${runNames[i]}: ${run.errors.length} error(s) outside any test. First: "${clean(firstLine(run.errors[0] && run.errors[0].message), 200)}"`);
  });

  // ----- 2. Result per requirement -----
  const reqs = new Map();
  for (const t of tests) for (const id of t.reqs) (reqs.get(id) || reqs.set(id, []).get(id)).push(t);
  const cell = (c) => {
    let s = `${c.passed} passed / ${c.failed} failed / ${c.known} known defect`;
    if (c.flaky) s += ` / ${c.flaky} flaky`;
    if (c.skipped) s += ` / ${c.skipped} skipped`;
    if (c.notRun) s += ` / ${c.notRun} not run`;
    if (c.absent) s += ` / ${c.absent} ${ABSENT}`;
    return s;
  };
  const statusOf = (list) => {
    const outcomes = list.flatMap((t) => t.outcomes);
    if (outcomes.some((o) => FAILED.has(o))) return 'Fail';
    if (list.some((t) => t.unstable)) return 'Unstable';
    if (outcomes.includes('known defect')) return 'Known defect';
    if (outcomes.every((o) => o === 'passed')) return 'Pass';
    return 'Incomplete';
  };
  const totals = { Pass: 0, 'Known defect': 0, Fail: 0, Unstable: 0, Incomplete: 0 };
  const reqRows = [...reqs.keys()].sort(byId).map((id) => {
    const list = reqs.get(id);
    const status = statusOf(list);
    totals[status]++;
    const priority = priorities ? priorities.get(id) || 'not in the SRS' : '?';
    return [id, priority, list.length, ...runs.map((_, i) => cell(count(list.map((t) => t.outcomes[i])))), status];
  });
  out.push('', '### Result per requirement', '');
  out.push('Status: "Fail" = at least 1 unexpected failure in any run; "Unstable" = no unexpected failure, and a test changed its outcome between the runs or passed only on a retry; "Known defect" = neither, and at least 1 test failed as predicted by a known defect; "Pass" = every test passed in every run; "Incomplete" = none of the above, and at least 1 test was skipped or not run.', '');
  out.push(table(['Requirement', 'Priority', 'Automated tests', ...runNames, 'Status'], reqRows));
  const noReq = tests.filter((t) => t.reqs.length === 0);
  if (noReq.length) out.push('', `${noReq.length} test(s) carry no requirement ID in the title and are not in this table: ${[...new Set(noReq.map((t) => `"${clean(t.title, 80)}" [${t.project}]`))].join(', ')}.`);

  // ----- 3. Tests that did not pass -----
  const notPassed = tests.filter((t) => t.outcomes.some((o) => o !== 'passed'));
  out.push('', '### Tests that did not pass', '');
  if (notPassed.length === 0) out.push('Every test passed in every run.');
  else {
    out.push(table(
      ['Test case', 'Project', 'Requirements', ...runNames, 'Known defect', 'First error (first line, at most 200 characters)'],
      notPassed.map((t) => {
        const note = (type) => [...new Set(t.annotations.filter((a) => a && a.type === type && a.description).map((a) => clean(a.description)))].join('; ');
        const known = note('known-defect') || (t.outcomes.some((o) => o === 'known defect' || o === 'unexpected pass') ? note('fail') : '');
        let error = clean(t.error, 200);
        if (!error && t.outcomes.includes('unexpected pass')) error = 'no error: the test passed although it is marked as expected to fail';
        if (!error && t.outcomes.includes('skipped')) error = clean(`skipped: ${note('skip') || note('fixme') || 'no reason given'}`, 200);
        return [t.label, t.project, t.reqs.join(', ') || '-', ...t.outcomes, known || '-', error || '-'];
      }),
    ));
  }

  // ----- 4. Flaky or unstable tests -----
  const unstable = tests.filter((t) => t.unstable);
  out.push('', '### Flaky or unstable tests', '');
  if (unstable.length === 0) out.push('No test changed its outcome between the runs.');
  else out.push(table(['Test case', 'Project', ...runNames], unstable.map((t) => [t.label, t.project, ...t.outcomes])));

  // ----- 5. Totals -----
  let total = `**Totals**: ${reqRows.length} requirements with at least 1 automated test in ${runs.length} run(s): Pass ${totals.Pass}, Known defect ${totals['Known defect']}, Fail ${totals.Fail}, Unstable ${totals.Unstable}`;
  if (totals.Incomplete) total += `, Incomplete ${totals.Incomplete}`;
  out.push('', `${total}.`);

  console.log(out.join('\n'));
}

main();
