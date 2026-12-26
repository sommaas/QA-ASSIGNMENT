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
