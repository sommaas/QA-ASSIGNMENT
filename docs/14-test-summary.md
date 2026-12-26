# Toolshop — Test summary report v1.4

| Item | Value |
| ----- | ----- |
| Version | 1.4 |
| Date | 2026-12-26 |
| Task | B11 of the brief: results, coverage, open defects, risks, go or no-go, reflection |
| Version under test | Normal version: https://practicesoftwaretesting.com (v2.5) and https://api.practicesoftwaretesting.com. Buggy version (defect hunting only): https://with-bugs.practicesoftwaretesting.com |
| Sources | `docs/11-execution-report.md` v1.0, `docs/12-defect-summary.md` v1.0, `docs/13-traceability.md` v1.0, `docs/01-srs.md` v1.5, `docs/07-qa-strategy.md` section 8 |
| Status | Drafted by the AI from the files above. **The recommendation of section 7 and the reflection of section 8 are to be read and confirmed by me.** |

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First version | Task B11, `docs/prompts/21-test-summary.md` |
| 1.1 | 2026-12-26 | Open point 8 closed: the Git identity of the commits is mine | My instruction |
| 1.2 | 2026-12-26 | The first runs on GitHub Actions: the API tests are green on CI, the UI tests cannot run there (sections 2, 3.3, 4, 6, 9) | `docs/11-execution-report.md` v1.1, section 10 |
| 1.3 | 2026-12-27 | The 16 defects of the buggy version have GitHub Issues #1 to #16 (sections 1, 4, 5.2, 9) | `docs/12-defect-summary.md` v1.1 |
| 1.4 | 2026-12-27 | I confirmed 147 of the 155 review decisions as drafted; 8 are open (sections 6 and 9) | `docs/00-ai-review-log.md`, "Decision status" of each round |

## 1. Summary

| Question | Answer |
| ----- | ----- |
| What was tested? | 123 requirements of the SRS (42 P1, 50 P2, 16 P3, 15 NFR) through 218 acceptance scenarios and 358 test cases; 89 of the cases are automated (49 API, 40 UI) |
| Did the suite pass? | Runs 2 and 3: 0 unexpected failures in 162 executions each. Run 1: 7 unexpected failures on WebKit while the demo did not answer for about 2 minutes (section 2) |
| Are all P1 requirements covered? | Yes: 42 of 42 P1 requirements have an acceptance scenario, a test case and an automated test that was executed (100 percent). 39 pass, 3 fail on a known possible defect |
| What is not covered? | 66 of 123 requirements have no automated test (43 P2, 16 P3, 7 NFR), and the 18 manual checks were not executed (section 3.3) |
| Open defects of the normal version | 36 possible defects (SRS section 7.1); 6 of them are reproduced by 7 automated tests in every run |
| Defects of the buggy version | 16 reported: 3 critical, 10 major, 3 minor (`docs/12-defect-summary.md`) |
| Recommendation | Normal version: **no-go**, draft, because of D40 and D44 (section 7). Buggy version: no-go |
| What still needs me | My confirmation of the review decisions and of the possible defects, the video (section 9) |

## 2. Results

Source: `docs/11-execution-report.md`. The 3 recorded runs are local (Windows 11, Node 24.16.0, Playwright 1.66.1, 3 workers, 0 retries); on GitHub Actions the API tests run and pass (50 of 50 on 2026-12-26 17:49 UTC, `docs/11-execution-report.md` section 10); the UI tests cannot run there.

| Run | Start (UTC) | Duration (seconds) | Executions | Passed | Failed (unexpected) | Known defect (failed as predicted) |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 1 | 2026-12-26 16:02:46 | 445 | 162 | 146 | 7 | 9 |
| 2 | 2026-12-26 16:28:48 | 254 | 162 | 153 | 0 | 9 |
| 3 | 2026-12-26 16:33:11 | 232 | 162 | 153 | 0 | 9 |

| Project | Executions per run | Passed (runs 2 and 3) | Known defect |
| ----- | ----- | ----- | ----- |
| `setup` | 1 | 1 | 0 |
| `api` | 49 | 45 | 4 |
| `chromium` | 40 | 37 | 3 |
| `firefox` (`@P1` tests) | 36 | 35 | 1 |
| `webkit` (`@P1` tests) | 36 | 35 | 1 |

**Run 1.** The 7 failures are 7 unrelated tests on WebKit that all started between 16:07:01 and 16:09:03 UTC; 6 ended in the test timeout of 60 seconds because the page did not load. In those minutes a second Playwright process used the same demo, in the first 10 minutes after the hourly reset of its database. The same 7 tests passed in runs 2 and 3 with nothing else running. No test was changed, weakened, retried or quarantined for it. Whether the 2 processes or the demo itself caused it is not known `[verify]`.

**Result per requirement, run 3** (`docs/13-traceability.md`):

| Priority | Requirements | With an automated test | Pass | Known defect | Fail | Not automated |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| P1 | 42 | 42 | 39 | 3 | 0 | 0 |
| P2 | 50 | 7 | 5 | 2 | 0 | 43 |
| P3 | 16 | 0 | 0 | 0 | 0 | 16 |
| NFR | 15 | 8 | 6 | 2 | 0 | 7 |
| All | 123 | 57 | 50 | 7 | 0 | 66 |

The 7 requirements with the status "Known defect": FR-AUTH-07 (D2), FR-AUTH-12 (D52), FR-CAT-03 and API-09 (D18), API-22 (D40, D44), NFR-06 (D40), NFR-08 (D53).

**Trust in a green result.** Each of the 89 automated tests was run once with a wrong expected value or without its known-defect mark and failed at the changed line: 49 of 49 API tests (`docs/evidence/shown-to-fail-api.md`) and 40 of 40 UI tests (`docs/evidence/shown-to-fail-ui.md`).

## 3. Coverage

### 3.1 The chain from requirement to test

| Link | Count | Check |
| ----- | ----- | ----- |
| Requirements | 123 | `docs/01-srs.md` v1.5 |
| Requirements with at least 1 acceptance scenario | 123 of 123 | `docs/evidence/tools/feature-check.js`: 218 scenarios, "All checks passed." |
| Requirements with at least 1 test case | 123 of 123 | `docs/evidence/tools/trace-check.js`: 358 cases, "All checks passed." |
| P1 requirements with an executed automated test | 42 of 42 (100 percent) | `docs/evidence/tools/traceability.js`, exit code 0 |
| Requirements with an executed automated test | 57 of 123 (46 percent) | `docs/13-traceability.md` section 2 |

### 3.2 Test cases

| Priority of the requirement | Test cases | Automated and executed | Not automated | Manual, not executed |
| ----- | ----- | ----- | ----- | ----- |
| P1 | 157 | 78 | 79 | 0 |
| P2 | 165 | 9 | 156 | 0 |
| P3 | 16 | 0 | 0 | 16 |
| NFR | 20 | 2 | 16 | 2 |
| All | 358 | 89 | 251 | 18 |

Level: 198 API cases, 160 UI cases. Technique: 140 equivalence partitioning, 56 boundary value analysis, 79 decision table, 18 state transition, 65 scenario.

### 3.3 What was not done

| Gap | Size | Reason |
| ----- | ----- | ----- |
| Planned cases that are not automated | 251 of 358 (79 P1, 156 P2, 16 NFR) | The test plan (v1.2, section 5.5) cut the build to the brief's minimum: every P1 requirement has at least 1 automated test, the journey, the data isolation checks and the accessibility smoke test |
| Manual checks | 18 of 18 not executed (16 P3, NFR-11 and NFR-15): the column "Result" of the CSV is empty | Not done in the time of the project |
| Accessibility | 2 of the 10 pages and forms of NFR-08 and NFR-09 are scanned (Home, Login) | Bare minimum: 1 axe smoke test file |
| CI | The workflow runs the 49 API tests on every push. The 40 UI tests do not run on CI | On a GitHub-hosted runner the UI shows the Cloudflare page "Performing security verification" and no page of the app loads. I decided not to work around the bot check: the UI tests run locally |
| Suite against the buggy version | Not possible unchanged: the buggy version is an older build (other routes, numeric IDs, no cart API) | The 16 defects were found by exploration scripts with evidence files |

## 4. Exit criteria of the strategy (section 8.3)

| # | Criterion | Result | Met |
| - | ----- | ----- | ----- |
| X1 | 42 of 42 P1 requirements with an executed automated test, and all planned P1 cases executed | 42 of 42 requirements; 78 of 157 planned P1 cases | Partly |
| X2 | At least 45 of 50 P2 requirements with an executed test | 7 of 50 | No |
| X3 | At least 13 of 16 P3 requirements with a recorded manual check | 0 of 16 | No |
| X4 | 15 of 15 NFR measures run with a recorded result | 8 of 15 | No |
| X5 | 0 failed tests with no ID | Runs 2 and 3: every failing test names a D-number. Run 1: 7 failures with no defect ID, explained by the environment | Yes for runs 2 and 3 |
| X6 | The same result of the `@P1` UI tests on Chromium, Firefox and WebKit | Runs 2 and 3: the same result on the 3 engines (35 passed, 1 known defect on Firefox and on WebKit) | Yes for runs 2 and 3 |
| X7 | 0 flaky tests over 3 valid runs that are neither fixed nor quarantined | 7 tests differ between run 1 and runs 2 and 3; explained, cause outside the tests, nothing fixed or quarantined. I decide whether run 1 is an invalid run by rule S1 (the count of S1 was not built) or whether 1 more run is recorded | Open |
| X8 | 0 critical or serious axe violations, or 1 defect per violated rule | 3 rules violated on Home and Login, recorded together as D53; 8 pages and forms not scanned | Partly |
| X9 | At least 5 defects of the buggy version reported | 16, each with SRS ID, severity, steps, expected and actual result and evidence | Yes |
| X10 | Run time on CI at most 15 minutes | CI (API tests only): 59 seconds for the job. Full suite, local: 232 to 254 seconds without the run 1 timeouts | Yes for what runs on CI |
| X11 | 0 secrets in the repository | The staged files of every commit since B4 were scanned for the 4 secret values of `.env` and for token-shaped text: 0 hits. The script `secret-scan.js` of the plan was not written; the CI workflow scans the tracked files. A scan of the whole Git history after B11: 0 hits for the email and password of the project account, 0 token-shaped strings; the public password of the demo admin is in `docs/evidence/openapi.json` 2 times, as the example value the vendor prints in its own spec (`docs/prompts/17-ci.md`, correction) | Yes for my own secrets, with another tool; the spec copy is for me to decide |
| X12 | 0 confirmed critical defects without an issue | The 3 defects of the buggy version drafted as critical have the issues #1, #2 and #3. The possible defects of the normal version are not confirmed and have no issue | Yes for the buggy version |

Entry criteria E7 and E8 (my decision on every possible defect and on every review finding) were not met when the 3 runs were recorded: the decisions are drafts of the AI.

## 5. Open defects

### 5.1 Normal version: 36 possible defects (SRS section 7.1)

None is confirmed by me yet, none has a GitHub Issue, and no severity is decided. The table lists the ones that weigh most for the release decision; the severity is a draft by the scale of `docs/12-defect-summary.md`.

| # | Possible defect | Requirement | Draft severity | Evidence |
| ----- | ----- | ----- | ----- | ----- |
| D40 | Any customer can change the status of any order | API-22, NFR-06 | Critical | Automated: TC-ADM-043 fails as predicted in all 3 runs |
| D44 | Brands and categories can be created and renamed with no token | API-22 | Critical | Automated: TC-ADM-029 fails as predicted in all 3 runs |
| D41 | Any customer can download another customer's invoice PDF | API-14, NFR-06 | Critical | Task A7, V51 |
| D43 | Any customer can change the status of, and reply to, another customer's message | API-17, API-22, NFR-06 | Critical | Task A7, V54 |
| D15 | Forgot password replaces the password of any registered email with a published value | FR-AUTH-13 | Critical | Task A7, V10 |
| D25 | Profile update with a used email shows the raw database error | FR-ACC-03, API-18 | Major | Task A7, V48 |
| D37 | The same cart can be ordered twice | FR-CHK-09, API-13 | Major | Task A7, V42 |
| D52 | "Sign out" does not end the token (valid for at most 300 seconds more) | FR-AUTH-12 | Major | Automated: TC-AUTH-062 on 3 engines |
| D53 | Accessibility: 1 critical and 2 serious axe rules on Home and Login | NFR-08 | Major | Automated: TC-CAT-049, TC-AUTH-070 |
| D2 | Registration accepts an email without "@" | FR-AUTH-07 | Major | Automated: TC-AUTH-019 |
| D18 | Search misses "Sledgehammer" for "hammer" | FR-CAT-03, API-09 | Major | Automated: TC-CAT-027 |

The other 25 possible defects are in SRS section 7.1 with their evidence. Toolshop is a demo for testers, so some of these may be intended; the SRS records them as differences from the expected behaviour and I decide their class.

### 5.2 Buggy version: 16 defects

| Severity (draft) | Count | Defects |
| ----- | ----- | ----- |
| Critical | 3 | BUG-01 (`GET /invoices` without a token lists all invoices), BUG-02 (a customer token lists all users), BUG-03 (no login after a password change) |
| Major | 10 | BUG-04 to BUG-13 |
| Minor | 3 | BUG-14 to BUG-16 |

All 16 are open. Each has a report in `docs/defects/BUG-nn.md` and evidence in `docs/defects/evidence/`. Each has a GitHub Issue, #1 to #16, linked in `docs/12-defect-summary.md` section 2.

## 6. Risks that remain

| # | Risk | Effect | What reduces it |
| - | ----- | ----- | ----- |
| 1 | 43 of 50 P2 requirements and all 16 P3 requirements have no executed test | A defect in sorting, filters, favourites, contact, invoices of the account or admin screens is not seen | The 251 cases are written with steps, data and expected result (`docs/10-test-cases.csv`) |
| 2 | 30 of the 36 possible defects were seen in task A7 and are not re-checked by an automated test | The app may have changed since; a possible defect may be fixed or worse | 63 known-defect cases are written; 7 are automated |
| 3 | The demo is shared and reset every hour; it did not answer for about 2 minutes in run 1 | A red run that is not a defect of the app, or a run that crosses the reset | 1 run at a time (also on CI); the setup project registers the project account again after a reset |
| 4 | The UI tests do not run on CI (Cloudflare bot check on GitHub-hosted runners) | A change that breaks a UI test is seen only when someone runs the suite locally; CI is green with the API tests alone | The API tests run on every push; `npm test` locally before a push; a runner on a local machine would close the gap |
| 5 | The review decisions were drafted by the AI and confirmed by me as drafted (147 of 155); the log has 1 rejected finding | The brief asks for at least 8 rejected findings with a reason | 8 findings whose request was not carried out after the scope cut are open: I decide whether to reject them |
| 6 | 3 full runs in 1 hour left 12 users and 24 orders that cannot be deleted | More than the plan's limit of 6 such users per hour; data in a shared demo | Everything is removed by the hourly reset; runs are spaced |
| 7 | Only 2 of 10 pages and forms were scanned for accessibility | NFR-08 and NFR-09 are mostly unknown | 10 cases are written (1 per page) |

## 7. Go or no-go

Rule: `docs/07-qa-strategy.md` section 8.4.

| Version | Recommendation | Reason |
| ----- | ----- | ----- |
| Normal version | **No-go** (draft, valid if I confirm D40 or D44 as a critical defect) | The rule says no-go when at least 1 confirmed critical defect is open. D40 (a customer changes any order) and D44 (catalog data is written without a login) fail in every run, and D41, D43 and D15 were observed in task A7. The second condition of the rule is not hit: every P1 requirement has an executed test |
| Buggy version | No-go | 3 critical defects are open (BUG-01, BUG-02, BUG-03) |

If I class D15, D40, D41, D43 and D44 as intended behaviour of a demo, the rule gives "go with conditions": major defects stay open (D2, D18, D25, D37, D52, D53), and the exit criteria X2, X3 and X4 are not met.

What the tested part shows: registration, login, the catalog, the product page, the cart, the checkout paid with "Cash on Delivery" (the only payment method the automated tests use) and the order list worked in runs 2 and 3 on Chromium, Firefox and WebKit.

## 8. Reflection

### 8.1 Where the AI was wrong

| # | What the AI did | How it was found | What it taught me | Record |
| - | ----- | ----- | ----- | ----- |
| 1 | It wrote the acceptance criterion "after sign out the previous token gets 401" (FR-AUTH-12) from the API spec in task A2 and never checked it in the live app. The UI sends no logout request at all | The automated test failed in task B6 | A requirement written from the spec is a claim. It became possible defect D52; the test was not changed to pass | `docs/prompts/16-automated-tests.md`, mistake 1 |
| 2 | It wrote an assertion that could not fail: "0 cart lines" checked right after opening the page, which is true for any page that has not loaded | The next assertion failed and showed the cart was still there | A green test proves nothing until it has been seen red. All 89 tests were then run with a wrong expected value | `docs/prompts/16-automated-tests.md`, mistake 2; `docs/evidence/shown-to-fail-ui.md` |
| 3 | It invented details in the acceptance scenarios: "2 clicks within 100 ms" (the number came from nowhere) and a 404 example for a request that was never sent | Checking each scenario against the SRS and the evidence files | Rule 4 of `CLAUDE.md` (never invent) needs a check after every draft, not only a rule | `docs/prompts/12-acceptance.md`, mistakes 1 and 2 |
| 4 | The counts of the first test plan were typed estimates that did not add up (10 items counted as 11, 16 as 14) | The reviewer agent, finding 6 of round PLAN-R1 | Numbers in a document come from a script that counts, not from the AI's text | `docs/prompts/11-test-plan.md`, mistake 1 |
| 5 | It planned to run the automated suite against the buggy version with `TARGET=buggy`. The buggy version is an older build and the suite cannot run on it | The first look at the buggy version in task B9 | An assumption about the environment is checked before a plan is built on it | `docs/prompts/19-defects.md`, mistake 1 |
| 6 | It let tokens reach places they must not: 10 cut-off login tokens in an output file of task A7 (found before the commit), and 2 sub-agents printed a short-lived token into their own tool output in task B9 | Reading the output file before committing; reading the agents' reports | Every commit is scanned for the secret values and token-shaped text before it is made; 0 hits in the repository | `docs/prompts/07-verify.md`; `docs/prompts/19-defects.md`, mistake 3 |
| 7 | Its first scripts and 1 test aimed "another customer changes a record" at the project account and at the demo admin's email | Reading the script before the first run; review TC-R1 finding 4 | "Own data only" has to be checked in every test that writes: the victim is always a throwaway user | `docs/prompts/07-verify.md`; `docs/prompts/16-automated-tests.md`, mistake 6 |
| 8 | Every order test bought the first product of the list; after about 30 orders in 1 hour it was out of stock and 2 Firefox tests failed | The screenshot of the failed test: "Out of stock" | Tests change the shared demo; test data is chosen so that the tests do not break each other | `docs/prompts/16-automated-tests.md`, mistake 3 |
| 9 | It planned much more than was needed and than it then built: 334 automated tests, 7 Playwright projects and scripts such as `secret-scan.js` in the plan; 89 tests and 5 projects exist | I stopped it and asked for the minimum of the brief | The AI does not limit scope by itself. The plan now states what was built (test plan v1.2, section 5.5) | `docs/08-test-plan.md` section 5.5 |
| 10 | As author it accepted almost everything its reviewer said: 1 rejected finding of 155 | The totals of `docs/00-ai-review-log.md` | An AI that reviews an AI is not a decision. The decisions are mine to take | `docs/00-ai-review-log.md` |

### 8.2 What worked

| Practice | Effect |
| ----- | ----- |
| A reviewer agent in a fresh context that only reads and reports | 155 findings in 5 rounds, among them the 3 critical findings of the test case review |
| Check scripts for every count (`feature-check.js`, `trace-check.js`, `traceability.js`, `execution-report.js`) | The numbers of the documents can be reproduced; `feature-check.js` and `trace-check.js` were tried with planted mistakes |
| Checking the SRS in the live app (task A7) | 53 differences between the spec, the UI and the API; 36 possible defects |
| The known-defect mark right before the 1 failing assertion | 7 tests stay red for the right reason and turn into a failure when the defect is fixed |
| Parallel sub-agents for independent work (5 defect hunters, proofs, report scripts) | The 16 defects of the buggy version were found and documented in 1 session |

### 8.3 What I would do differently

| # | Change |
| - | ----- |
| 1 | Check every acceptance criterion in the live app while writing the SRS, not 5 tasks later |
| 2 | Fix the scope of the automation (the brief's minimum) before the test plan is written, so the plan and the result match |
| 3 | Decide the review findings round by round, instead of leaving 155 drafts to the end |
| 4 | Create the GitHub repository on day 1, so that CI and the issues exist during the work |
| 5 | Record the 3 runs with at least 1 hour between them and with nothing else using the demo |

## 9. Open points

| # | Point | Owner |
| - | ----- | ----- |
| 1 | 147 of the 155 review decisions confirmed as drafted on 2026-12-27. Open: DESIGN-R1 finding 42, STRATEGY-R1 findings 10, 21 and 33, PLAN-R1 findings 7, 14, 19 and 22 (reject or keep); the log has 1 rejected finding and the brief asks for at least 8 | Me |
| 2 | Decide the class and severity of the 36 possible defects and of the 16 defects; confirm or change section 7 | Me |
| 3 | Decide S-1, O-1, O-2, O-3 and the status "Proposed" of the 2 ADRs | Me |
| 4 | Done on 2026-12-26: repository `sommaas/QA-ASSIGNMENT`, 6 secrets set, the workflow is green with the API tests | Closed |
| 5 | Done on 2026-12-27: issues #1 to #16. The severities on them are still the draft (point 2) | Closed |
| 6 | Record the 5-minute video and add the link to the README | Me |
| 7 | X7: decide about run 1, or record 1 more run | Me |
| 8 | Done on 2026-12-26: my Git name and email are set for this repository only (`git config --local`) and are the author of every commit (test plan, risk PR-07) | Me |
