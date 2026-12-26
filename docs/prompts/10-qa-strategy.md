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
