---
name: test-cases
description: Derive test cases for one SRS area with named test design techniques (equivalence partitioning, boundary value analysis, decision table, state transition) and append them to docs/10-test-cases.csv. Use when asked to write or extend test cases.
---

# Derive test cases for one area

Argument: the SRS area and, optionally, the technique to apply.

## Inputs

- `docs/09-acceptance/<area>.feature` — the scenarios to cover
- `docs/01-srs.md` — limits and rules
- `docs/04-interfaces.md` — field constraints and error codes

## Steps

1. Pick the technique that fits each requirement and show the model first:
   - **EP**: list the valid and invalid partitions of each input.
   - **BVA**: list each limit with the values just below, at and just above it.
   - **Decision table**: list conditions, actions and every rule.
   - **State transition**: list states, events and the transition table, including invalid transitions.
2. Write one test case per partition, boundary value, rule or transition.
3. Append the rows to `docs/10-test-cases.csv`.

## CSV columns

`ID,SRS ID,Title,Preconditions,Steps,Test data,Expected result,Priority,Type,Technique,Level,Automated`

- `ID`: `TC-<AREA>-nnn`, never reused.
- `Type`: Positive, Negative or Boundary.
- `Technique`: EP, BVA, DT, ST or Scenario.
- `Level`: UI or API.
- `Automated`: the test file once it exists, otherwise `No`.

## Rules

- Expected results are exact: message text, status code, field value, count.
- Each case stands alone: preconditions say what data must exist, and it is created for that case.
- No duplicates: before adding a case, search the CSV for the same input and expected result.
- Test data is concrete ("7 characters: `Abcde1!`"), never "an invalid value".
- No real passwords. Use `<valid password>` and synthetic examples that are not in use.
- Fields containing commas or line breaks are wrapped in double quotes.
