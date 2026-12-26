---
name: review-artifact
description: Run an independent AI review round on a project artefact (SRS, design, strategy, test plan, test cases) and record the findings for the human to decide. Use when asked to "review the SRS", "run SRS-R1", "review test cases" and similar.
---

# Run a review round

Arguments: the file to review and the round name, for example `docs/01-srs.md SRS-R1`.

## Steps

1. Start the `qa-reviewer` agent in a fresh context. Give it only the file path and the round name. Do **not** give it your own opinion of the artefact or a list of things you expect it to find.
2. The reviewer saves its table to `docs/reviews/<ROUND>-raw.md`. Never retype or reword a finding.
3. Write `docs/reviews/<ROUND>-decisions.json` with, per finding number: **Decision** (Accepted / Changed / Rejected), **Reason**, **Applied in**. Then run `node docs/evidence/tools/review-log.js <ROUND>` to build the round in `docs/00-ai-review-log.md`.
4. For each finding, check the evidence the reviewer cited. Draft a recommended decision and a one-sentence reason. Recommend **Rejected** when the reviewer is wrong, when the evidence contradicts it, when it is out of scope, or when the cost outweighs the value. A round where nothing is rejected has not been checked.
5. Show the recommendations to the human and wait. The human may overrule any of them.
6. Apply only the Accepted and Changed findings to the artefact. Raise its version and add a change-history row that names the round.
7. Add a row to `docs/00-ai-usage-log.md`.

## Rules

- The reviewer's findings are claims. Verify each against `docs/evidence/` before recommending Accept.
- Never delete a finding from the log, including rejected ones.
- "Changed" means the problem is real but the fix applied differs from the suggested one; say what was done instead.
- A reason is specific: it names the evidence or the trade-off. "Not needed" is not a reason.
