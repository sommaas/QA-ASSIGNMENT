// Checks docs/07-qa-strategy.md against docs/01-srs.md. Reads files only, no network.
// Usage: node docs/evidence/tools/strategy-check.js
// Exit code 1 when a check fails.
const fs = require('fs');
const path = require('path');

const docs = path.join(__dirname, '..', '..');
const strategy = fs.readFileSync(path.join(docs, '07-qa-strategy.md'), 'utf8');
const srs = fs.readFileSync(path.join(docs, '01-srs.md'), 'utf8');
const problems = [];
const ID = /\b(?:FR-[A-Z]+-\d{2}|API-\d{2}|NFR-\d{2})\b/g;

// Requirements and their priority, from the first two relevant cells of the SRS rows.
const reqs = {};
for (const line of srs.split('\n')) {
  const m = line.match(/^\| ((?:FR-[A-Z]+|API|NFR)-\d{2}) \|/);
  if (!m) continue;
  const p = line.match(/\| (P[123]) \|/);
  reqs[m[1]] = p ? p[1] : 'NFR';
}
const possibleDefects = [...srs.matchAll(/^\| (D\d+) \|.*$/gm)].filter((m) => /possible defect/i.test(m[0])).map((m) => m[1]);

// "FR-CAT-04 to FR-CAT-10" -> every ID in between.
function ids(text) {
  const expanded = text.replace(/((?:FR-[A-Z]+|API|NFR)-)(\d{2}) to \1(\d{2})/g, (_, pre, a, b) => {
    const out = [];
    for (let i = +a; i <= +b; i++) out.push(pre + String(i).padStart(2, '0'));
    return out.join(', ');
  });
  return expanded.match(ID) || [];
}

const band = (s) => (s >= 15 ? 'P1' : s >= 8 ? 'P2' : 'P3');
// The risk table has 8 columns; the planning table of section 3.5 also starts its rows with a risk ID.
const risks = strategy.split('\n').filter((l) => /^\| R-\d{2} \|/.test(l) && l.split('|').length === 10).map((l) => {
  const c = l.split('|').slice(1, -1).map((x) => x.trim());
  return { id: c[0], reqs: ids(c[2]), defects: c[3].match(/\bD\d+\b/g) || [], impact: parseInt(c[4], 10), likelihood: +c[5], score: +c[6], priority: c[7] };
});

for (const r of risks) {
  if (r.impact * r.likelihood !== r.score) problems.push(`${r.id}: ${r.impact} x ${r.likelihood} is not ${r.score}`);
  if (band(r.score) !== r.priority) problems.push(`${r.id}: score ${r.score} is ${band(r.score)}, the row says ${r.priority}`);
  for (const q of r.reqs) if (!reqs[q]) problems.push(`${r.id}: ${q} is not in the SRS`);
  for (const d of r.defects) if (!possibleDefects.includes(d)) problems.push(`${r.id}: ${d} is not a possible defect in SRS 7.1`);
  if (r.likelihood === 5 && r.defects.length === 0) problems.push(`${r.id}: likelihood 5 with no possible defect cited`);
}
for (let i = 1; i < risks.length; i++) {
  const a = risks[i - 1];
  const b = risks[i];
  if (a.score < b.score || (a.score === b.score && a.impact < b.impact)) problems.push(`order: ${a.id} stands before ${b.id}`);
}

const inRisk = new Set(risks.flatMap((r) => r.reqs));
const noRisk = Object.keys(reqs).filter((q) => !inRisk.has(q));
if (noRisk.length) problems.push(`requirements under no risk: ${noRisk.join(', ')}`);
const nfrRows = new Set((strategy.match(/^\| NFR-\d{2} \|/gm) || []).map((l) => l.slice(2, 8)));
const nfrMissing = Object.keys(reqs).filter((q) => reqs[q] === 'NFR' && !nfrRows.has(q));
if (nfrMissing.length) problems.push(`NFRs with no row in section 2.1: ${nfrMissing.join(', ')}`);

const cited = new Set(risks.flatMap((r) => r.defects));
const uncited = possibleDefects.filter((d) => !cited.has(d));
if (uncited.length) problems.push(`possible defects in no risk: ${uncited.join(', ')}`);
const byP1 = possibleDefects.filter((d) => risks.some((r) => r.priority === 'P1' && r.defects.includes(d)));

const banned = /\b(fast|easy|properly|correctly|user-friendly|appropriate|should work)\b/gi;
const hits = strategy.match(banned);
if (hits) problems.push(`banned words: ${hits.join(', ')}`);

const count = (p) => risks.filter((r) => r.priority === p).length;
const countReq = (p) => Object.values(reqs).filter((x) => x === p).length;
console.log(`SRS: ${Object.keys(reqs).length} requirements (P1 ${countReq('P1')}, P2 ${countReq('P2')}, P3 ${countReq('P3')}, NFR ${countReq('NFR')}); ${possibleDefects.length} possible defects`);
console.log(`Strategy: ${risks.length} risks (P1 ${count('P1')}, P2 ${count('P2')}, P3 ${count('P3')})`);
console.log(`Possible defects cited by a P1 risk: ${byP1.length}; by another risk only: ${possibleDefects.length - byP1.length - uncited.length}`);
const p1UnderLower = Object.keys(reqs).filter((q) => reqs[q] === 'P1' && !risks.some((r) => r.priority === 'P1' && r.reqs.includes(q)));
console.log(`P1 requirements under no P1 risk (kept at P1 depth by section 3.3): ${p1UnderLower.join(', ') || 'none'}`);
console.log(problems.length ? `PROBLEMS (${problems.length}):\n- ${problems.join('\n- ')}` : 'All checks passed.');
process.exit(problems.length ? 1 : 0);
