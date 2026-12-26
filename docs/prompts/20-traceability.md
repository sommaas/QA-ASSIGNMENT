# Prompt 20 — Traceability matrix (task B10)

Tool: Claude Code, model `claude-fable-5-2` (sub-agent for the matrix script)

```
Write docs/evidence/tools/traceability.js (Node only, plus the installed
Playwright CLI; it prints Markdown to stdout). Chain: every requirement of
docs/01-srs.md -> acceptance scenarios (tags in docs/09-acceptance/*.feature)
-> test cases (docs/10-test-cases.csv, column "SRS ID") -> automated tests
(the titles of `npx playwright test --list --reporter=json`, not parsed from
the source because some titles are built in a loop) -> status (the latest
docs/evidence/runs/run-*.json; "Not run" when there is none).
Output: a summary per priority (P1, P2, P3, NFR), the line "P1 requirements
with a scenario, a test case and an automated test: n of n (x percent)", the
matrix with 1 row per requirement in SRS order, and the lists "P1 requirements
without an automated test", "Automated tests whose test case ID is not in the
CSV" and "Automated tests that cite a requirement ID not in the SRS" ("none"
when empty). Exit code 1 if a P1 requirement has no scenario, no test case or
no automated test. Do not read .env, do not run the tests, do not change
another project file. Check 5 requirements by hand against the sources.
```

**Result**: `docs/13-traceability.md` v1.0, generated from `docs/evidence/runs/run-3.json` (2026-12-26 16:33 UTC), exit code 0. 123 requirements, each with an acceptance scenario and a test case. P1: 42 of 42 with a scenario, a test case and an automated test (100 percent); 39 pass, 3 known defect, 0 fail. All priorities: 57 of 123 requirements have an automated test (50 pass, 7 known defect); 66 are not automated (43 P2, 16 P3, 7 NFR). Of the 7 checks of section 4, 6 found nothing; 1 found that the title of TC-AUTH-041 cites API-04 while the CSV has API-04 and API-17 (left as it is: the test asserts the API-04 part only)

**Checks**

| # | Check | Result |
| - | ----- | ----- |
| 1 | `node docs/evidence/tools/traceability.js` on the project, no result file yet | Exit code 0; 123 requirements, 218 scenarios, 358 test cases, 89 listed tests (49 api, 40 ui); P1 42 of 42 (100 percent); every status "Not run" or "Not automated" |
| 2 | 5 rows by hand against the sources (FR-AUTH-08, FR-CART-03, API-13, API-22, NFR-08): scenario tags by `grep` in the feature files, cases by `trace-check.js --counts` and `grep` in the CSV, tests by `grep` of the titles in `tests/` | Same counts and same IDs in all 5 rows: scenarios 1, 1, 8, 7, 1; test cases 2, 2, 17, 29, 5; automated tests 2, 2, 3, 4, 2 |
| 3 | Totals: matrix rows counted by `grep` per priority and status against the summary table; scenarios counted by `grep` | 123 rows; the 4 priority rows agree with the summary; 218 scenarios |
| 4 | Scratch copy outside the project with 2 planted result files (a predicted failure, a failure in 1 of 3 browsers, a flaky test, a skipped test, a test with no result) | The file that started last was used; the rows showed "Known defect", "Fail", "Flaky", "Skipped", "Not run" and "Pass" as planted; the 6 status columns of each summary row add up to its number of requirements |
| 5 | Scratch copy with planted gaps: a P1 requirement with no scenario and no case, 2 P1 requirements that lose their only test, a test with an unknown case ID, with no case ID, with an unknown requirement ID, with no requirement ID | Exit code 1; "40 of 43 (93 percent)"; each planted gap is in the list it belongs to and on stderr |
| 6 | A result file in UTF-16 with `--run`; a missing `--run` file; a listing that fails | Read; exit code 2 with the reason; exit code 2 with the reason |
| 7 | Folder listings of `test-results/` and `playwright-report/` before and after a run of the script | Unchanged: the listing writes no report and runs no test |

**Where the AI was wrong**

| # | Mistake | Correction |
| - | ----- | ----- |
| 1 | The first version listed the automated tests of a row in the order of the spec files | Sorted by test case ID |

**Found by the script**

| # | Finding | For the human to decide |
| - | ----- | ----- |
| 1 | TC-AUTH-041: the title of the automated test cites API-04; the CSV gives the case API-04 and API-17. The row API-17 (P2) therefore shows 1 automated case and no automated test | Add API-17 to the title, or remove it from the case |
| 2 | The column "Automated" of the CSV says "No" for all 340 cases that are not manual; 89 of them have a listed test. The script takes "automated" from the Playwright list, not from that column | Update the column or leave it |
