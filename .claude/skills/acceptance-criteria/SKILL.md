---
name: acceptance-criteria
description: Write Given/When/Then acceptance scenarios (Gherkin .feature files) for one SRS area. Use when asked for acceptance criteria, BDD scenarios or feature files.
---

# Write acceptance scenarios for one area

Argument: the SRS area, for example `AUTH` or `CART`.

## Inputs

- `docs/01-srs.md` — the requirements of the area (latest version)
- `docs/04-interfaces.md` — request and response details
- `docs/evidence/feature-inventory.md` — exact UI messages

## Steps

1. List every P1 and P2 requirement of the area.
2. Write `docs/09-acceptance/<area>.feature` with one `Feature` and at least one `Scenario` per listed requirement.
3. Report which requirements have a happy, a negative and a boundary scenario, and which do not and why.

## Rules

- Every scenario is tagged with its SRS ID and priority: `@FR-AUTH-01 @P1`. Add `@negative` or `@boundary` where it applies, and `@api` or `@ui` for the level.
- One behaviour per scenario. `When` holds exactly one action.
- `Then` is observable and exact: the message text in quotes, the URL, the status code, the count.
- Use `Scenario Outline` with an `Examples` table for partitions and boundaries; name the technique in a comment above it.
- `Given` sets state through data ("a registered customer with an empty cart"), not through UI steps.
- Never mention selectors, waits or implementation details.
- Never put a real password in a feature file. Write "a valid password".
- Do not write a scenario for behaviour the SRS does not state. If a behaviour is missing from the SRS, report it as an SRS gap.
