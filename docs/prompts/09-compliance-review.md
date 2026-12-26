# Prompt 09 — Compliance review of the design (task A9, round DESIGN-R1)

**Tool**: Claude Code. The reviewer ran in a fresh context (it has not seen how the design documents were written). The `qa-reviewer` agent type was not loaded in this session, so a general-purpose agent was started with the instruction to read `.claude/agents/qa-reviewer.md` and act as that agent; the prompt below followed that instruction.

## Prompt 1 — the reviewer

```
Round name: DESIGN-R1. Artefacts to review, together, as "the design":
  docs/02-architecture.md   (v1.0)
  docs/03-data-model.md     (v1.0)
  docs/04-interfaces.md     (v1.0)
  docs/05-adr/0001-framework.md and docs/05-adr/0002-test-data-and-auth.md (v1.0)

Review them against docs/01-srs.md v1.2 (the requirements) and
docs/evidence/a7-verification.md (what was checked in the live app after the
first three design documents were written). The design documents 02, 03 and
04 were written against SRS v1.1, before task A7, so expect statements that
A7 has since answered or contradicted.

Save your report to docs/reviews/DESIGN-R1-raw.md with three parts, in this
order.

Part A — compliance table. One row for EVERY requirement that has priority
P1 in SRS v1.2 (take the list from the SRS yourself and state how many you
found). Columns:
  Requirement | Design elements that cover it (document and element ID:
  endpoint row, IF-nn, seam S-n, risk T-n, DFD process, entity, ADR section)
  | Status | What is missing or in conflict
Status is exactly one of: Compliant (the design covers every part of the
acceptance criteria and agrees with it), Partial (covered, but a part of the
criteria has no design element or is still marked [verify] although A7
answered it), Missing (no design element), Conflict (the design states
something the SRS v1.2 or the A7 record contradicts). Start each row with the
requirement ID, not with a number.

Part B — design parts that no requirement asks for. Every element of the
design (endpoint row, interface, entity, data store, process, seam, risk,
ADR rule) that cites no SRS ID or cites one that does not ask for it.
Number these U1, U2, ...

Part C — findings, in your standard table (# | Location | Finding |
Severity | Evidence | Suggested fix), numbered 1, 2, 3, ... Every Partial,
Missing and Conflict row of Part A must lead to a finding here; group rows
that share one cause. Add the findings of your design checklist: diagrams
that disagree with tables, wrong methods or status codes, missing error
paths, keys and cardinalities the answers do not support, claims in the two
ADRs that the evidence does not support, rules in the ADRs that contradict
CLAUDE.md or the brief.

End with your summary line. Do not edit any other file. Do not decide.
```

## Prompt 2 — the decisions and the changes (after the review)

```
For each finding of docs/reviews/DESIGN-R1-raw.md: open the place it names
and the evidence it cites, and draft a decision (Accepted, Changed or
Rejected) with a reason that states what was checked. A finding is rejected
when the evidence does not support it, when it repeats a decided finding, or
when the fix would cost more than the risk it removes; say which.
Save the decisions to docs/reviews/DESIGN-R1-decisions.json and build the
log with review-log.js.

Then apply the accepted and changed findings to the design documents
(02, 03, 04 become v1.1; the ADRs v1.1 where touched) and write
docs/06-compliance-review.md: the Part A table with an Action column and the
status after the changes, and the Part B list with a decision per item
(keep and say why, add a requirement, or remove).
```

The decisions are a draft for me to read and confirm; the log says so.

## Result

| Item | Value |
| ----- | ----- |
| Reviewer output | `docs/reviews/DESIGN-R1-raw.md`: 42 P1 requirements (25 Compliant, 14 Partial, 0 Missing, 3 Conflict), 36 design parts with no requirement, 45 findings (2 Critical, 27 Major, 15 Minor, 1 Info) |
| Decisions drafted | 35 accepted, 10 changed, 0 rejected. No finding was rejected because each one was checked against the evidence and held, at least in part; where a part did not hold, the decision is "Changed" and the reason says which part (findings 22, 42, 43) |
| Changed | `docs/02-architecture.md`, `docs/03-data-model.md`, `docs/04-interfaces.md` v1.1; both ADRs v1.1; `docs/01-srs.md` v1.3; `docs/06-compliance-review.md` (new) |

## Checks the AI ran because a finding could not be settled from the files

| Finding | Question | Check | Result |
| ----- | ----- | ----- | ----- |
| 27 | Does the cart seam need `cart_quantity` as well as `cart_id`? | `design-checks.js` E2 | Yes: with `cart_id` alone the home-page badge is missing |
| 33 | Can a throwaway user who placed an order be deleted? | `design-checks.js` E3 | No: 409 |
| 40 | Did the engine check really find the product cards? | `design-checks.js` E1 | The first check counted 27 elements; the repeat counts 9 cards in each of 3 engines |
| 35 | Is the project account gone after a reset? | Seen by accident: the database was reset at 12:00:19 UTC during this task | Yes; the account was registered again (`reset-observed.txt`) |

## What the AI got wrong in this task

| # | Mistake | How it was noticed | Fix |
| - | ----- | ----- | ----- |
| 1 | The first pass over `docs/04-interfaces.md` named the postcode lookup "IF-13" in 3 places; it is IF-12 | Reading the changed file | Replaced |
| 2 | A note said the invoice numbers "start again at INV-2026000001" and that 218 invoices showed other users' activity | The numbers did not add up (61 numbers below 23) | Counted again: 20 invoices dated after the reset, numbers INV-2026000005 to 000024; the other invoices are seeded data |
| 3 | The data model cited SRS question Q20 for order status transitions; Q20 is about admin forms | Search of the SRS for the cited questions | New question Q51 in SRS v1.3 |
