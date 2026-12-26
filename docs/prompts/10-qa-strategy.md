# Prompt 10 — QA strategy (task A10, round STRATEGY-R1)

**Tool**: Claude Code.

## Prompt 1 — the draft (v1.0)

```
You are a QA lead. Write docs/07-qa-strategy.md, version 1.0, as a draft for
review.

Inputs: docs/01-srs.md v1.2 (requirements, priorities, differences D1 to
D51), docs/evidence/a7-verification.md, the two ADRs in docs/05-adr/, the
brief (tasks A10 and B1 to B11).

Required content:
- Scope: in and out, each out-of-scope item with its reason.
- Risk table: risks of THIS application, not of web shops in general. Each
  risk names what goes wrong, the SRS IDs, the evidence (D or V number),
  impact 1-5, likelihood 1-5, score = impact x likelihood, priority P1-P3.
  Define both scales and the score ranges before the table. Likelihood rests
  on what task A7 saw, not on opinion.
- What each risk priority gets: test design depth, automation, engines.
- Test mix: levels and types with planned amounts, tool and the risks each
  one answers. Name the design techniques and the values they give.
- How tests are handled for behaviour that A7 already found wrong, without
  weakening an assertion.
- Entry, suspension and exit criteria: every one a number that a script or a
  count can check.
- Risks to the testing itself, with a response each.
- No banned words (CLAUDE.md section 6). Every number has a unit.
```

**Checks after the draft, and what they changed**

| # | Check (script) | Result | Change |
| - | ----- | ----- | ----- |
| 1 | Every requirement of the SRS sits under at least 1 risk | FR-AUTH-04 was under none | Added to R-11 |
| 2 | No P1 requirement sits only under a P2 or P3 risk | FR-ACC-04 (P1) was only under R-14, scored 4 × 3 = 12 (P2). The draft's own scale gives likelihood 5 to a failure seen in A7, and D14 was seen | R-14 is 4 × 5 = 20, P1 |
| 3 | Score = impact × likelihood and priority follows the score, for all 22 risks | 0 problems | — |
| 4 | Banned words | 0 | — |

## Prompt 2 — the review (round STRATEGY-R1)

The `qa-reviewer` agent type was not loaded in that session, so the review was started as a general-purpose agent in a fresh context and told to follow the agent file. The review log says so in the "Reviewer" row.

```
First read .claude/agents/qa-reviewer.md and act exactly as the agent it
defines for this whole task: its role, review method, checklists, output
format and rules bind you. You may read any file in the repository. You may
write ONLY your own report file docs/reviews/STRATEGY-R1-raw.md. Do not edit
any other file, do not run anything against the live application, do not
decide. Use only Read, Grep, Glob and Write.

Artefact to review: docs/07-qa-strategy.md (v1.0). Round name: STRATEGY-R1.

Save the report to docs/reviews/STRATEGY-R1-raw.md under the same short
header style as docs/reviews/SRS-R1-raw.md (artefact and version, reviewer,
date 2026-12-26, prompt file docs/prompts/10-qa-strategy.md). The findings
table must be the only table in the file whose rows start with a bare number,
and no cell may contain the pipe character except as the column separator.
Another review round (DESIGN-R1) may be in progress in docs/reviews/; ignore
its files.

In your final message to me, return the full findings table and the summary
line.
```

**Result**: 33 findings (1 Critical, 23 Major, 8 Minor, 1 Info), saved unchanged in `docs/reviews/STRATEGY-R1-raw.md`.

## Prompt 3 — decisions and version 2.0

```
For each of the 33 findings of docs/reviews/STRATEGY-R1-raw.md: open the
evidence the reviewer names and check whether the finding is true. Then
draft a decision (Accepted, Changed or Rejected) with the reason and the
place where it is applied, in docs/reviews/STRATEGY-R1-decisions.json. Reject
a finding only when the evidence does not support it; do not reject to reach
a number. Where a finding cannot be settled from the files, check it in the
live app on a throwaway user and save the script and its output in
docs/evidence/. Then write docs/07-qa-strategy.md v2.0, build the log with
node docs/evidence/tools/review-log.js STRATEGY-R1, and write a script that
checks the risk table against the SRS. The decisions are a draft: I confirm
them.
```

**Result**: 27 accepted, 6 changed (findings 4, 5, 7, 10, 30, 31), 0 rejected. Strategy v2.0; ADR 0002 v1.2 (data budget); SRS v1.4 (D15 evidence, Q45).

**Checks made for the decisions**

| # | Check | Result | Used in |
| - | ----- | ----- | ----- |
| 1 | Live, `docs/evidence/tools/reset-password-check.js`: forgot password on a throwaway user | Old password → 401; the value the spec publishes → 200 with a token; user deleted (204) | Finding 11, R-03 |
| 2 | `docs/evidence/tools/strategy-check.js` (new): score = impact × likelihood, priority from the score, order of the table, every SRS requirement under a risk, all 15 NFRs in section 2.1, every possible defect cited, likelihood 5 only with a cited possible defect, banned words | First run of v2.0 text: 0 problems in the table; it showed that the text named 9 P2 and 3 P3 risks where the table has 10 and 2, and "25 of the 34" defects under P1 risks where the count is 27. Both corrected | Findings 4, 7, 8 |
| 3 | Class of D8, D9, D26, D27, D28, D33, D48 in SRS 7.1 | All 7 "SRS gap" | Finding 9 |
| 4 | Text search of the SRS for `<TBD` | 2 hits (change history, glossary) | Finding 24 |
| 5 | `node_modules/playwright/types/testReporter.d.ts` | A test expected to fail that fails has the outcome "expected" | Findings 22, 28 |

**Where the AI was wrong in this task**

| # | What the AI did | How it was found | Correction |
| - | ----- | ----- | ----- |
| 1 | Raised the score of R-14 from 12 to 20 so that a P1 requirement would sit under a P1 risk: the score was fitted to the wanted result | Reviewer, finding 6 | R-14 split into two events (8 and 10, both P2); the requirement keeps its own priority |
| 2 | Wrote 6 risks as "what can go wrong" although the SRS states that behaviour as the requirement (SRS gaps) | Reviewer, finding 9 | Risks reworded as breaches; the gaps moved to the residual-risk table |
| 3 | Search partitions that could not find the one search defect on file (D18) | Reviewer, finding 19 (Critical) | Partitions by position of the term, with an oracle computed from `GET /products` |
| 4 | Stated the account takeover of R-03 as a fact with no evidence for the second half | Reviewer, finding 11 | Checked live; the statement was true and now has its output file |
| 5 | Promised "reported as failed" for `test.fail()` tests without checking what Playwright reports | Reviewer, finding 22 | Mechanism named: mark after the controls, JSON report and a counting script |
| 6 | Left 2 possible defects (D13, D16) out of every risk, and an earlier decision (SRS-R1, finding 19: "carried to the strategy as a risk") was not carried out | Reviewer, findings 8 and 3 | R-25; residual risk N1; the script now fails on an uncited possible defect |
| 7 | In the v2.0 text: wrong counts of P2 and P3 risks and of defects under P1 risks | Own script, check 2 | Corrected before the commit |
