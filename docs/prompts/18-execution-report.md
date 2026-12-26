# Prompt 18 — Execution report (task B8)

Tool: Claude Code, model `claude-fable-5-2` (sub-agent for the report script).

```
Write docs/evidence/tools/execution-report.js (Node only, no dependency). Input:
1 to 3 result files of the Playwright json reporter (docs/evidence/runs/run-N.json).
Output on stdout, as Markdown: (1) a table of the runs: start time (UTC), duration
in seconds, tests run, passed, failed (unexpected), known defect (failed as
predicted), skipped, flaky, counts per project; (2) the result per requirement ID
read from the test titles, with the priority from docs/01-srs.md, the number of
automated tests (1 test = 1 case in 1 project), "n passed / n failed / n known
defect" per run and a status Pass, Fail, Known defect or Unstable; (3) the tests
that did not pass, with the known-defect annotation and the first line of the
first error (no colour codes, at most 200 characters, tokens replaced by
"<token>"); (4) the tests whose outcome differs between the runs or that passed
on a retry; (5) 1 line of totals. Do not read .env, print no environment value.
Test it on 1 file, on the same file 3 times and on a copy with 1 status changed
by hand. Do not run the suite and do not edit any other project file.
```

**Result**: `docs/11-execution-report.md` v1.0 from 3 recorded local runs of 162 executions each (16:02, 16:28 and 16:33 UTC on 2026-12-26). Run 1: 7 unexpected failures on WebKit inside about 2 minutes while a second Playwright process used the demo; runs 2 and 3: 0 unexpected failures. 9 executions fail as predicted by a known defect in every run. Per requirement in runs 2 and 3: 50 pass, 7 known defect. The script found no difference between its counts and the `stats` block of the 3 files (no `[verify]` line)

**Checks**

No result file of a real run existed when the script was written (`test-results/results.json` and `docs/evidence/runs/` were empty), so the checks ran on synthetic files (24 tests, 5 projects) built with the field names of `JSONReporter._serializeReport` in `node_modules/playwright/lib/runner/index.js` (Playwright 1.66.1). The synthetic files are not kept in the repository.

| # | Check | Result |
| - | ----- | ----- |
| 1 | The script on 1 file | Exit code 0; 5 parts printed; 16 requirements: Pass 10, Known defect 4, Incomplete 2; "No test changed its outcome between the runs." |
| 2 | The script on the same file 3 times | Exit code 0; the same statuses and totals as check 1, with 3 run columns; no flaky test |
| 3 | A copy with 1 test (`TC-AUTH-051`, chromium) changed by hand from passed to failed, given as run 2 | `FR-AUTH-09` changes from Pass to Fail, the test appears in "Tests that did not pass" and in "Flaky or unstable tests" as passed, failed, passed; nothing else changes (`diff` of the two outputs) |
| 4 | A second copy with a flaky test, a known-defect test that passes, a timeout, a test that did not run, a test missing from the file and a skipped test that passes | Statuses Unstable, Fail, Fail, Unstable, Unstable, Unstable as defined under the table |
| 5 | An error message with colour codes, a string shaped like a JWT, a "\|" and 300 more characters | The output holds no colour code and no "eyJ"; the cell shows "<token>", an escaped "\|" and 200 characters |
| 6 | The counts of the script against the `stats` block of the same file; then `stats.expected` raised by 5 by hand | No difference on the unchanged files; a `[verify]` line names the difference on the changed one |
| 7 | The priorities read from `docs/01-srs.md` | 123 requirement rows read: P1 42, P2 50, P3 16, NFR 15; a requirement ID that is not in the SRS is shown as "not in the SRS" |
| 8 | No argument, a missing file, a file that is not a reporter file | A message on stderr and exit code 1, no partial report |
| 9 | `process.env`, `dotenv`, `require(` and `readFileSync` searched in the script | `process.env` and `dotenv`: 0 occurrences; 2 modules (`fs`, `path`); 2 reads (the result files named as arguments, `docs/01-srs.md`) |

**Open point**: the script still has to be run once on a real result file; a `[verify]` line under the "Runs" table would show a file that it misreads.
