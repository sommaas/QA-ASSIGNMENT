// Checks docs/09-acceptance/*.feature against docs/01-srs.md. Reads files only, no network.
// Usage: node docs/evidence/tools/feature-check.js [--table]
//   --table  also prints one line per requirement: scenarios, examples, negative, boundary
// Exit code 1 when a check fails.
const fs = require('fs');
const path = require('path');

const docs = path.join(__dirname, '..', '..');
const dir = path.join(docs, '09-acceptance');
const srs = fs.readFileSync(path.join(docs, '01-srs.md'), 'utf8');
const problems = [];

const priority = {};
for (const line of srs.split('\n')) {
  const m = line.match(/^\| ((?:FR-[A-Z]+|API|NFR)-\d{2}) \|/);
  if (m) priority[m[1]] = (line.match(/\| (P[123]) \|/) || [, 'NFR'])[1];
}
const possibleDefects = [...srs.matchAll(/^\| (D\d+) \|.*$/gm)].filter((m) => /possible defect/i.test(m[0])).map((m) => m[1]);

const scenarios = [];
for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.feature')).sort()) {
  const lines = fs.readFileSync(path.join(dir, file), 'utf8').split('\n');
  let tags = [];
  let cur = null;
  let inExamples = false;
  let header = null;
  lines.forEach((raw, i) => {
    const line = raw.trim();
    const where = `${file}:${i + 1}`;
    if (!line || line.startsWith('#')) return;
    if (line.startsWith('@')) {
      tags = line.split(/\s+/); // belongs to the next Scenario or to the next Examples block
      return;
    }
    const sc = line.match(/^(Scenario Outline|Scenario):\s*(.+)$/);
    if (sc) {
      cur = { file, where, name: sc[2], outline: sc[1] === 'Scenario Outline', tags, exampleTags: [], steps: [], rows: 0, columns: new Set() };
      scenarios.push(cur);
      tags = [];
      inExamples = false;
      return;
    }
    if (/^Feature:/.test(line)) { tags = []; return; }
    if (!cur) return;
    if (/^Examples:/.test(line)) { inExamples = true; header = null; cur.exampleTags.push(...tags); tags = []; return; }
    if (line.startsWith('|')) {
      if (!inExamples) return; // a data table of a step
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (!header) { header = cells; cells.forEach((c) => cur.columns.add(c)); } else {
        if (cells.length !== header.length) problems.push(`${where}: an Examples row has ${cells.length} cells, the header has ${header.length}`);
        cur.rows++;
      }
      return;
    }
    const st = line.match(/^(Given|When|Then|And|But)\s+(.+)$/);
    if (st) {
      const kw = st[1] === 'And' || st[1] === 'But' ? (cur.steps.length ? cur.steps[cur.steps.length - 1].kw : '?') : st[1];
      cur.steps.push({ kw, text: st[2], real: st[1] });
      return;
    }
    problems.push(`${where}: line not understood: ${line.slice(0, 60)}`);
  });
}

const byReq = {};
for (const s of scenarios) {
  const ids = s.tags.filter((t) => /^@(FR-[A-Z]+|API|NFR)-\d{2}$/.test(t)).map((t) => t.slice(1));
  const prios = s.tags.filter((t) => /^@P[123]$/.test(t)).map((t) => t.slice(1));
  const main = ids[0];
  if (!ids.length) problems.push(`${s.where}: no SRS ID tag (${s.name})`);
  for (const id of ids) if (!priority[id]) problems.push(`${s.where}: ${id} is not in the SRS`);
  if (main && priority[main] !== 'NFR' && prios[0] !== priority[main]) problems.push(`${s.where}: ${main} is ${priority[main]} in the SRS, the scenario says ${prios[0] || 'nothing'}`);
  if (main && priority[main] === 'NFR' && prios.length) problems.push(`${s.where}: ${main} has no priority in the SRS, the scenario has ${prios[0]}`);
  if (!s.tags.includes('@ui') && !s.tags.includes('@api')) problems.push(`${s.where}: no @ui or @api tag`);
  const order = s.steps.map((x) => x.kw).filter((k, i, a) => i === 0 || a[i - 1] !== k).join(' ');
  if (order !== 'Given When Then') problems.push(`${s.where}: steps are "${order}", not "Given When Then"`);
  const whens = s.steps.filter((x) => x.kw === 'When').length;
  if (whens !== 1) problems.push(`${s.where}: ${whens} When steps, 1 is allowed`);
  const used = new Set((s.steps.map((x) => x.text).join(' ').match(/<[^<>]+>/g) || []).map((p) => p.slice(1, -1)));
  if (s.outline) {
    if (!s.rows) problems.push(`${s.where}: Scenario Outline with no Examples row`);
    for (const c of s.columns) if (!used.has(c)) problems.push(`${s.where}: column "${c}" is used by no step`);
  }
  for (const d of [...s.tags, ...s.exampleTags].filter((t) => /^@D\d+$/.test(t))) if (!possibleDefects.includes(d.slice(1))) problems.push(`${s.where}: ${d} is not a possible defect in SRS 7.1`);
  if (/password\s*[:=]\s*\S|Bearer\s+ey/i.test(s.steps.map((x) => x.text).join(' '))) problems.push(`${s.where}: looks like a secret`);
  for (const id of ids) {
    const r = (byReq[id] = byReq[id] || { scenarios: 0, examples: 0, negative: false, boundary: false, manual: false });
    r.scenarios++;
    r.examples += s.outline ? s.rows : 1;
    if (s.tags.includes('@negative')) r.negative = true;
    if (s.tags.includes('@boundary')) r.boundary = true;
    if (s.tags.includes('@manual')) r.manual = true;
  }
}

const missing = Object.keys(priority).filter((id) => !byReq[id]);
const mustHave = missing.filter((id) => priority[id] === 'P1' || priority[id] === 'P2');
if (mustHave.length) problems.push(`P1 or P2 requirements with no scenario: ${mustHave.join(', ')}`);

const defectsTagged = new Set(scenarios.flatMap((s) => [...s.tags, ...s.exampleTags]).filter((t) => /^@D\d+$/.test(t)).map((t) => t.slice(1)));
const count = (p) => Object.keys(priority).filter((id) => priority[id] === p);
const withScenario = (p) => count(p).filter((id) => byReq[id]).length;
const cases = scenarios.reduce((t, s) => t + (s.outline ? s.rows : 1), 0);
console.log(`Feature files: ${new Set(scenarios.map((s) => s.file)).size}; scenarios: ${scenarios.length} (${scenarios.filter((s) => s.outline).length} outlines); cases with the Examples rows counted: ${cases}`);
for (const p of ['P1', 'P2', 'P3', 'NFR']) console.log(`${p}: ${withScenario(p)} of ${count(p).length} requirements have a scenario`);
console.log(`Requirements with no scenario: ${missing.join(', ') || 'none'}`);
console.log(`Scenarios tagged @negative: ${scenarios.filter((s) => s.tags.includes('@negative')).length}; @boundary: ${scenarios.filter((s) => s.tags.includes('@boundary')).length}; @manual: ${scenarios.filter((s) => s.tags.includes('@manual')).length}`);
console.log(`Possible defects with a tagged scenario: ${defectsTagged.size} of ${possibleDefects.length}; without: ${possibleDefects.filter((d) => !defectsTagged.has(d)).join(', ') || 'none'}`);
const onlyHappy = Object.keys(byReq).filter((id) => (priority[id] === 'P1' || priority[id] === 'P2') && !byReq[id].negative && !byReq[id].boundary);
console.log(`P1 and P2 requirements with neither a negative nor a boundary scenario (${onlyHappy.length}): ${onlyHappy.join(', ')}`);
if (process.argv.includes('--table')) {
  console.log('\n| SRS ID | Priority | Scenarios | Cases | Negative | Boundary |');
  console.log('| ----- | ----- | ----- | ----- | ----- | ----- |');
  for (const id of Object.keys(priority)) {
    const r = byReq[id];
    console.log(r ? `| ${id} | ${priority[id]} | ${r.scenarios} | ${r.examples} | ${r.negative ? 'yes' : 'no'} | ${r.boundary ? 'yes' : 'no'} |` : `| ${id} | ${priority[id]} | 0 | 0 | no | no |`);
  }
}
console.log(problems.length ? `PROBLEMS (${problems.length}):\n- ${problems.join('\n- ')}` : 'All checks passed.');
process.exit(problems.length ? 1 : 0);
