# Prompt 12 — Acceptance scenarios (task B2)

**Tool**: Claude Code, with the project skill `.claude/skills/acceptance-criteria/SKILL.md`.

## Prompt — used once per area (AUTH, CAT, PROD, CART, CHK, ACC, CON, ADM, API, NFR)

```
Use the acceptance-criteria skill for the area <AREA>.

Inputs: docs/01-srs.md v1.4 (the acceptance criteria of the area),
docs/04-interfaces.md (request and answer details).

Write docs/09-acceptance/<area>.feature:
- at least 1 scenario for every requirement of the area, P3 and NFR included,
  so that the traceability matrix has a scenario for every requirement;
  P3 scenarios are tagged @manual;
- tags: the SRS ID, the SRS priority, @ui or @api, @negative or @boundary
  where it applies;
- where SRS 7.1 records a possible defect for the behaviour, the scenario
  still states what the SRS requires and carries the tag @D<number>;
- exactly 1 When step; Then is exact: the message in quotes, the URL, the
  status code, the count; Given sets state through data;
- Scenario Outline with an Examples table for partitions and boundaries, the
  technique named in a comment above it;
- no selector, no wait, no real password;
- nothing the SRS does not state. A statement still marked [verify] in the
  SRS gets no scenario; list it instead.

Then report which requirements have a happy, a negative and a boundary
scenario, and which do not and why.
```

**Result**: 10 feature files, 216 scenarios (56 outlines), 356 cases with the Examples rows counted. 42 of 42 P1, 50 of 50 P2, 16 of 16 P3 requirements and 15 of 15 NFRs have a scenario; all 34 possible defects have a tagged scenario. Index and report: `docs/09-acceptance/README.md`.

**Checks after the draft, and what they changed**

| # | Check | Result | Change |
| - | ----- | ----- | ----- |
| 1 | `docs/evidence/tools/feature-check.js` (new): SRS ID exists, priority equals the SRS, level tag, step order, exactly 1 When, Examples columns used, `@D` tags are possible defects, every P1 and P2 requirement has a scenario | First run: 111 problems, all from the script itself: it took the tags of the scenario after an outline for tags of an Examples table. Script corrected; then 0 problems | — |
| 2 | The same script with 3 planted mistakes (wrong priority, an ID that does not exist, a second When step) | All 3 reported, plus the requirement that lost its scenario | — |
| 3 | Own reading of each file against the SRS text and the evidence | 4 details were not in the SRS or the evidence | See the table below |

**Where the AI was wrong in this task**

| # | What the AI wrote | Why it was wrong | Correction |
| - | ----- | ----- | ----- |
| 1 | `GET /brands/{unknown id}` → 404 as the example of API-18 | That request was never sent; the 404 body was seen for `GET /products/{unknown id}` (`api-probe-run1.txt`) | Example changed to the request that was seen |
| 2 | "clicks 'Confirm' 2 times within 100 ms" | The SRS says "twice"; 100 ms is a number the AI made up (36 ms was observed once) | "2 times in a row without waiting for the answer" |
| 3 | The parent category named "Hand Tools" in the filter scenario | FR-CAT-08 names no parent category | "a parent category" |
| 4 | "clicks 'Login'" in 4 scenarios | The SRS does not give the label of the button | "submits the login form" |
