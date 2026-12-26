---
name: srs-area
description: Write or extend the requirements for ONE area of the SRS (docs/01-srs.md) from the evidence files. Use when asked to fill an SRS area such as "login and registration", "cart" or "API requirements".
---

# Write one SRS area

Argument: the area to fill, for example `Cart` or `API requirements`.

You are a senior business analyst writing an SRS for testers.

## Inputs (read them first)

- `docs/evidence/feature-inventory.md` — what was seen in the live app
- `docs/evidence/openapi.json` — the API specification
- Screenshots in `docs/evidence/`
- `docs/01-srs.md` — the skeleton and the areas already written
- `CLAUDE.md` — ID formats and writing rules

## Steps

1. Find every behaviour for the area in the inventory and in the spec. List them before writing.
2. Write one table row per behaviour in the matching section of `docs/01-srs.md`. Do not touch other areas.
3. Add every assumption to section 6 "Open questions".
4. Report the count of requirements added, and the count tagged `[verify]`.

## Rules

- One behaviour per requirement. IDs `FR-<AREA>-01`, `02` ... (API: `API-nn`, non-functional: `NFR-nn`). Never renumber existing IDs.
- Priority: P1 (must work for release), P2 (important), P3 (nice to have).
- Acceptance criteria are pass/fail testable: exact messages in double quotes, exact limits with units, exact states and status codes. Never "fast", "user-friendly", "properly" or "correctly".
- Include negative and boundary behaviour: empty, too long, wrong format, duplicate, unauthorised.
- Fill the Source column: `Screen: <page>`, `API: <METHOD> <path>` or `Assumption`.
- If something is not in the inputs, write Source = Assumption and add `[verify]`.
- Do not invent endpoints, fields or messages.
- Non-functional requirements always carry a number or a pass/fail check in the Measure column.
