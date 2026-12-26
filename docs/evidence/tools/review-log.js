// Builds one round of docs/00-ai-review-log.md from two files:
//   docs/reviews/<ROUND>-raw.md        the reviewer's findings table, unchanged
//   docs/reviews/<ROUND>-decisions.json  decision, reason and "applied in" per finding number;
//                                        optional "reviewer": how the reviewer was really started
// so that reviewer text is never retyped. Also refreshes the totals table.
// Usage: node docs/evidence/tools/review-log.js SRS-R1
const fs = require('fs');
const path = require('path');

const round = process.argv[2];
if (!round) throw new Error('usage: review-log.js <ROUND>');
const root = path.join(__dirname, '..', '..');
const raw = fs.readFileSync(path.join(root, 'reviews', `${round}-raw.md`), 'utf8');
const dec = JSON.parse(fs.readFileSync(path.join(root, 'reviews', `${round}-decisions.json`), 'utf8'));
const logPath = path.join(root, '00-ai-review-log.md');

const SEVERITIES = ['Critical', 'Major', 'Minor', 'Info'];
const findings = raw.split('\n').filter((l) => /^\| \d+ \|/.test(l)).map((line) => {
  const cells = line.replace(/^\|\s*/, '').replace(/\s*\|\s*$/, '').split(' | ');
  const sev = cells.findIndex((c, i) => i >= 3 && SEVERITIES.includes(c.trim()));
  if (sev === -1) throw new Error(`no severity in row ${cells[0]}`);
  return { n: cells[0].trim(), location: cells[1].trim(), finding: cells.slice(2, sev).join(' | ').trim(), severity: cells[sev].trim() };
});

const count = { Accepted: 0, Changed: 0, Rejected: 0 };
const rows = findings.map((f) => {
  const d = dec.decisions[f.n];
  if (!d) throw new Error(`no decision for finding ${f.n}`);
  if (!(d[0] in count)) throw new Error(`bad decision "${d[0]}" for finding ${f.n}`);
  count[d[0]]++;
  return `| ${f.n} | ${f.location} | ${f.finding} | ${f.severity} | **${d[0]}** | ${d[1]} | ${d[2]} |`;
});
const sevCount = SEVERITIES.map((s) => `${findings.filter((f) => f.severity === s).length} ${s}`).join(', ');

const section = [
  `<!-- ROUND:${round}:START -->`,
  `## ${round}`,
  '',
  '| Item | Value |',
  '| ----- | ----- |',
  `| Artefact | ${dec.artefact} |`,
  `| Date | ${dec.date} |`,
  `| Reviewer | ${dec.reviewer || '`qa-reviewer` agent, fresh context, read-only'} |`,
  `| Raw reviewer output | \`docs/reviews/${round}-raw.md\` (with the reviewer's evidence and suggested fix per finding) |`,
  `| Findings | ${findings.length} (${sevCount}) |`,
  `| Decisions | ${count.Accepted} accepted, ${count.Changed} changed, ${count.Rejected} rejected |`,
  `| Decision status | ${dec.status || 'Drafted by the AI after checking each finding against the evidence. **To be read and confirmed by me before submission.**'} |`,
  '',
  '| # | Location | Finding (reviewer, unchanged) | Severity | Decision | Reason | Applied in |',
  '| - | ----- | ----- | ----- | ----- | ----- | ----- |',
  ...rows,
  `<!-- ROUND:${round}:END -->`,
].join('\n');

let log = fs.readFileSync(logPath, 'utf8');
const re = new RegExp(`<!-- ROUND:${round}:START -->[\\s\\S]*?<!-- ROUND:${round}:END -->`);
log = re.test(log) ? log.replace(re, section) : `${log.trimEnd()}\n\n${section}\n`;

// Totals table: one row per round found in docs/reviews, in the order of the rounds in the log.
const totals = [];
for (const m of log.matchAll(/<!-- ROUND:([A-Z0-9-]+):START -->[\s\S]*?\| Artefact \| (.*?) \|[\s\S]*?\| Findings \| (\d+)[\s\S]*?\| Decisions \| (\d+) accepted, (\d+) changed, (\d+) rejected \|/g)) totals.push({ round: m[1], artefact: m[2], n: +m[3], a: +m[4], c: +m[5], r: +m[6] });
const sum = (k) => totals.reduce((s, t) => s + t[k], 0);
const table = ['| Round | Artefact | Findings | Accepted | Changed | Rejected |', '| ----- | ----- | ----- | ----- | ----- | ----- |',
  ...totals.map((t) => `| ${t.round} | ${t.artefact} | ${t.n} | ${t.a} | ${t.c} | ${t.r} |`),
  `| **Total** | | **${sum('n')}** | **${sum('a')}** | **${sum('c')}** | **${sum('r')}** |`].join('\n');
log = log.replace(/\| Round \| Artefact \| Findings \|[\s\S]*?\| \*\*Total\*\* \|.*\|/, table);
fs.writeFileSync(logPath, log);
console.log(`${round}: ${findings.length} findings -> ${count.Accepted} accepted, ${count.Changed} changed, ${count.Rejected} rejected. Totals: ${sum('n')} findings, ${sum('r')} rejected.`);
