# Prompt 11 — Test plan (task B1, round PLAN-R1)

**Tool**: Claude Code.

## Prompt 1 — the draft (v1.0)

```
You are a test manager. Write docs/08-test-plan.md, version 1.0, as a draft
for review.

Inputs: docs/01-srs.md v1.4, docs/07-qa-strategy.md v2.0, the two ADRs,
docs/04-interfaces.md, the brief (tasks B1 to B11 with their hours and
minimums).

Required content (brief, task B1): scope, approach, test levels,
environments, schedule, roles, risks and mitigations, entry, exit and
suspension criteria, deliverables.

Rules:
- Do not repeat the strategy. Where the strategy fixes a rule, name the
  section. The plan adds what the strategy leaves open: which tests, in which
  files, in what order, by whom, where, and what is delivered.
- Replace the planning numbers of strategy 3.5 by a test inventory built
  bottom-up from the acceptance criteria of the SRS: per test file the SRS
  IDs, what is covered, the number of tests as Playwright reports them, and
  the known-defect tests with their D-numbers. Do not fit the numbers to the
  strategy's; say why they differ.
- Check the inventory against the data budget of strategy 7.1.
- The deadline is not known: give the schedule in working days and hours and
  mark the dates as open.
- Project risks are those of the schedule and the deliverables; the risks to
  the testing itself stay in the strategy.
- No banned words (CLAUDE.md section 6). Every number has a unit.
```

**Checks after the draft, and what they changed**

| # | Check (script) | Result | Change |
| - | ----- | ----- | ----- |
| 1 | The sums of the inventory tables | API 142 tests, 33 known-defect; UI 88 tests, 36 `@P1`, 10 known-defect: equal to the totals written in the text | — |
| 2 | Every possible defect of SRS 7.1 is named in the plan | 34 of 34 | — |
| 3 | Every requirement of the SRS is named in the plan | FR-CAT-10 and NFR-10 were named nowhere | FR-CAT-10 added to `products.api.spec.js` (the inclusive price range is tested there); a row for NFR-10 added to the totals |
| 4 | Banned words | 0 | — |
| 5 | Own reading against `CLAUDE.md` section 7 | The draft put the long-running and timing tests in `tests/slow/` and `tests/timing/` and the setup in `tests/`; the rule names `tests/ui/` and `tests/api/` only | Files moved to `tests/api/` and `tests/ui/` with the suffixes `.slow.spec.js` and `.timing.spec.js`; setup in `tests/ui/auth.setup.js` |

## Prompt 2 — the review (round PLAN-R1)

Given to the `qa-reviewer` agent (`.claude/agents/qa-reviewer.md`) in a fresh context. It got the file path and the round name only, not the author's view of the draft.

```
Artefact to review: docs/08-test-plan.md (v1.0). Round name: PLAN-R1. Repository root: d:\Development\QA_project.

Save the report to docs/reviews/PLAN-R1-raw.md under the same short header style as docs/reviews/STRATEGY-R1-raw.md (artefact and version, reviewer, date 2026-12-26, prompt file docs/prompts/11-test-plan.md). The findings table must be the only table in the file whose rows start with a bare number, and no cell may contain the pipe character except as the column separator.

In your final message, return the full findings table and the summary line.
```

Result: `docs/reviews/PLAN-R1-raw.md`, 33 findings (1 Critical, 19 Major, 13 Minor, 0 Info).

## Prompt 3 — decisions and version 1.1

```
For each finding of docs/reviews/PLAN-R1-raw.md: open the evidence the
reviewer cites and check the claim before you draft a decision. Reject a
finding only when the evidence does not support it. Where a finding rests on
something nobody checked, check it in the live app with a saved script and a
throwaway user. Write docs/reviews/PLAN-R1-decisions.json, run
review-log.js, then apply the decisions: plan v1.1, and the ADRs and the
strategy where a decision changes them. The numbers of the plan must come
from the test cases, printed by a script, not typed by hand.
```

**What was checked, and what it changed**

| # | Check | Result | Change |
| - | ----- | ----- | ----- |
| 1 | Finding 1: do the invoices left by refused orders carry data of the request? | `verify-invoices-after.txt`: both keep the billing state and postal code of the request | The 2 cases of D36 find "their" invoice by a unique billing street; no extra throwaway owners |
| 2 | Finding 4: does the spec ask for a token on catalog writes? | Script over `openapi.json`: `POST`, `PUT`, `PATCH` on `/brands`, `/categories`, `/products` have no `security` entry; the 3 `DELETE` operations have `apiAuth` | D20 is a static case on the saved spec |
| 3 | Finding 17: can a customer who sent 1 message be deleted? | Live, `message-user-delete-check.js`: 204, the message stays | No extra left-over users; ADR 0002 C12 extended |
| 4 | Finding 6: do the items of a row add up to its count? | Row 5: 10 against 11; row 12: 16 against 14 | The inventory is printed from the CSV by `trace-check.js --plan` |
| 5 | Findings 13, 16, 31: the reset times, the worker restart, the footer text | `reset-observed.txt` (17 and 19 seconds past the hour); `test.d.ts` line 6715; `feature-inventory.md` line 7: all as the reviewer says | Start rule E9, shared-record rule, build identity |
| 6 | `strategy-check.js` after strategy v2.1 | All checks passed | — |
| 7 | Banned words in plan v1.1 | 0 | — |

**Decisions**: 23 accepted, 10 changed, 0 rejected (drafted by the AI, to be confirmed by me). No finding was rejected because each one held against the evidence it cites; in 10 the fix differs from the suggested one, with the reason in the log.

**Where the AI was wrong in this task**

| # | Mistake of the AI (author of v1.0) | Found by | Correction |
| - | ----- | ----- | ----- |
| 1 | The counts of the inventory were typed estimates that did not add up (10 items counted as 11, 16 as 14) and the check compared only the column sums | Reviewer, finding 6 | Counts come from the CSV by script |
| 2 | 2 known-defect tests counted invoices of an account that 4 workers use at once, so they could not give a result that can be trusted | Reviewer, finding 1 | Unique billing street per test |
| 3 | The journey was given "FR-CHK-01 to FR-CHK-10" although 1 run cannot assert both FR-CHK-01 and FR-CHK-02 | Reviewer, finding 8 | An ID only where a criterion is asserted |
| 4 | "No run starts in the last 15 minutes" was kept although X10 allows 23 minutes | Reviewer, finding 13 | E9 depends on the measured run time |
| 5 | B9 was planned with 90 minutes and 4 sessions of 45 minutes | Reviewer, finding 20 | 2 sessions first; estimate of 3 hours |
| 6 | The plan promised a JSON report that ADR 0001 did not configure, and would have uploaded traces with typed passwords and tokens from a public repository | Reviewer, findings 24 and 30 | ADR 0001 v1.2 |
| 7 | Plan v1.0 said "a test is committed only after I read it", which is not how the work is done: the AI commits its draft per task | Own reading while applying the review | Section 3, rule 3: a deliverable is final only when I confirmed it |
| 8 | The first version of the test cases had 3 accessibility cases for the 5 pages of NFR-08 and 2 for the 5 forms of NFR-09 | Own check of the plan's numbers against the SRS | 10 cases, 1 per page |
