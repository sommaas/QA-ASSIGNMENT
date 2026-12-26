# Prompt 13 — Test cases (task B3)

Tool: Claude Code, model `claude-fable-5-2`, skill `test-cases`.

```
Derive the test cases for docs/10-test-cases.csv from the acceptance scenarios
in docs/09-acceptance/ and the SRS, one area at a time, with the techniques of
strategy 4.1 (EP, BVA, decision table, state transition). Columns: ID, SRS ID,
Title, Preconditions, Steps, Test data, Expected result, Priority, Type,
Technique, Level, Automated, plus Scenario, Known defect, Data left, Shown to
fail, Result. Concrete data, exact messages and status codes from the SRS and
the evidence only; no real password. 1 case = 1 automated test. Write a script
that checks the chain SRS -> scenario -> case and measures E1 and E2.
```

**Result**: 352 cases (334 to automate, 18 manual); EP 135, BVA 55, DT 79, ST 18, Scenario 65; every one of the 123 requirements and of the 34 possible defects has a case. The models are in `docs/10-test-design.md`.

**Checks**

| # | Check | Result |
| - | ----- | ----- |
| 1 | `node docs/evidence/tools/trace-check.js` | All checks passed; E1 and E2 hold |
| 2 | 6 mistakes planted in the CSV (unknown SRS ID, wrong priority, duplicate ID, unknown scenario, unknown defect, a defect without a case) | 9 problems reported, exit code 1; file restored |
| 3 | Every API operation, quoted UI text and UI route of the cases against `openapi.json`, the SRS and the evidence files (one-off script) | 0 not found (`DELETE /products` is the intended 405 case) |
| 4 | Every case ID cited in `docs/10-test-design.md` against the CSV (one-off script) | 11 wrong descriptions corrected |

**Where the AI was wrong**

| # | Mistake | Correction |
| - | ----- | ----- |
| 1 | The same case twice (guest opens `/admin/dashboard` under FR-AUTH-14 and FR-ADM-01) | 1 case with both IDs |
| 2 | D20 had no case; 10 scenarios had no case | A static case on the saved spec; cases added or named |
| 3 | API-04 was 2 cases for 10 rows; NFR-08 and NFR-09 had 5 cases for 10 pages | 1 case per row |
| 4 | The design document described 11 cases wrongly (for example a "duplicate favourite" case that is the add, list, delete case) | Checked by script against the CSV |
