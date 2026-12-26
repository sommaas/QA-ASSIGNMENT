# Toolshop — Test plan v1.2

| Item | Value |
| ----- | ----- |
| Version | 1.2 — scope of the automation cut to the minimum of the brief (section 5.5) |
| Date | 2026-12-26 |
| Based on | `docs/01-srs.md` v1.4, `docs/07-qa-strategy.md` v2.1, `docs/05-adr/0001-framework.md` v1.2, `docs/05-adr/0002-test-data-and-auth.md` v1.3, `docs/10-test-cases.csv`, the brief (tasks B1 to B11) |
| Status | Reviewed by the AI reviewer; the 33 decisions of PLAN-R1 were drafted by the AI and confirmed by me as drafted on 2026-12-27, except findings 7, 14, 19 and 22 (decision open, see `docs/00-ai-review-log.md`) |

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First draft by the AI | Task B1, `docs/prompts/11-test-plan.md` |
| 1.1 | 2026-12-26 | Review round PLAN-R1 applied: 33 findings (23 accepted, 10 changed, 0 rejected). The inventory is counted from the test cases by a script and split into 2 build waves; IDs only where a criterion is asserted; data budget per hour for all runs; shared records named as open decision O-3; start rule of a run tied to its measured time; where the recorded runs are made and the fallback; rules for CI evidence; buggy-version run; manual checks scheduled; estimates next to the hours of the brief; scored project risks; steps for a new possible defect | `docs/00-ai-review-log.md`, round PLAN-R1 |
| 1.2 | 2026-12-26 | My decision during B6: build the minimum of the brief (at least 40 UI and 30 API tests), not the 334 automated cases of sections 5.1 to 5.3. New section 5.5 states what was built and what was left out. Sections 5.1 to 5.3, 7 and 11 keep the numbers of v1.1 as the full inventory; the case counts changed with review TC-R1 (358 cases) and 2 new possible defects (D52, D53) | Task B6; my instruction of 2026-12-26 ("do the bare minimum") |

## 1. Purpose and references

The QA strategy says what is tested and how deeply. This plan says which tests are written, in which files, in what order, by whom, in which environment, and what is delivered. Where the strategy already fixes a rule, this plan names the section and does not repeat it.

| Reference | Used for |
| ----- | ----- |
| `docs/01-srs.md` v1.4 | 123 requirements: 42 P1, 50 P2, 16 P3, 15 NFR; 34 possible defects of the normal version (section 7.1) |
| `docs/07-qa-strategy.md` v2.1 | Risks R-01 to R-25, test mix, techniques, known-defect rule, entry, suspension and exit criteria |
| ADR 0001 v1.2, ADR 0002 v1.3 | Tool, projects, timeouts, reporters, accounts, session, test data |
| `docs/04-interfaces.md` v1.1 | Request and answer shapes for the API tests |
| `docs/10-test-cases.csv` | The list of test cases. Every number of sections 5 and 6.1 is printed from it by `node docs/evidence/tools/trace-check.js --plan` |
| The brief | Tasks B1 to B11 and their minimums |

## 2. Test items and scope

| Test item | Version | Address |
| ----- | ----- | ----- |
| Toolshop web UI, normal version | Page title "Practice Software Testing - Toolshop - v5.0"; footer "v2.5, Built 2026-12-22, Angular 20.0.5" (both read on 2026-12-26) | `BASE_URL` |
| Toolshop REST API, normal version | Spec title "Toolshop API", version 5.0.0, saved in `docs/evidence/openapi.json` (88 operations) | `API_URL` |
| Toolshop, buggy version (UI and API) | Not recorded yet `[verify in task B9]` | `BUGGY_BASE_URL`, `BUGGY_API_URL` |

The setup project reads the page title and the footer at the start of every run and writes them into the report. A build that changes between two recorded runs is stated in the execution report.

In scope and out of scope are those of strategy sections 2.1 and 2.2. This plan adds nothing to either list. Summary of what is **not** tested: everything SRS 1.2 excludes, load tests, forgot password on a real account, creating a product with no token, deleting a brand or category that still has products, mobile viewports.

## 3. Approach

| Step | What happens | Input | Output | Task |
| ----- | ----- | ----- | ----- | ----- |
| 1 | Acceptance scenarios in Gherkin: 1 feature file per area (8 files), `api.feature` for the API requirements and `non-functional.feature` for the NFRs; each scenario tagged with its SRS ID | SRS | `docs/09-acceptance/*.feature` | B2 |
| 2 | Test cases derived from the scenarios with the techniques of strategy 4.1; `trace-check.js` measures E1 and E2 | Scenarios | `docs/10-test-cases.csv`, `docs/10-test-design.md` | B3 |
| 3 | AI review of the test cases, my decisions | Test cases | Round TC-R1 in the review log | B4 |
| 4 | Framework: configuration, page objects, API client, fixtures, auth setup | ADRs | `playwright.config.js`, `src/` | B5 |
| 5 | Automated tests written from the test cases: wave 1, then wave 2 (section 5.1) | Test cases | `tests/api/`, `tests/ui/` | B6 |
| 6 | Each new test is shown to fail (strategy section 6) before it is trusted | Test | Column "Shown to fail" of the CSV | B6 |
| 7 | CI workflow | Suite | `.github/workflows/tests.yml` | B7 |
| 8 | 3 recorded full runs, flaky analysis | Suite | `docs/11-execution-report.md` | B8 |
| 8a | The 18 manual checks, each run once | Cases with "Manual" in the CSV | Column "Result" of the CSV | B8 |
| 9 | The suite run against the buggy version, then exploratory sessions | Charters of strategy section 4 | GitHub Issues, `docs/12-defect-summary.md` | B9 |
| 10 | Traceability matrix built by a script from the SRS, the feature files, the CSV and the JSON report | All of the above | `docs/13-traceability.md` | B10 |
| 11 | Test summary with the go or no-go rule of strategy 8.4 | Reports | `docs/14-test-summary.md`, README | B11 |

Rules that hold in every step:

1. **IDs.** The chain SRS ID → scenario → test case → automated test is kept by the IDs: a scenario carries the tag `@FR-AUTH-08`, a test case the column "SRS ID", a test title the form `TC-AUTH-001 FR-AUTH-08 <what> @P1 @smoke`. A test case carries an SRS ID only when it asserts a criterion of that requirement; there are no ID ranges. 1 test case is 1 automated test with its own title, so a table of 5 endpoints is 5 cases.
2. **Areas.** A test case takes the area of the screen or endpoint it exercises: an error-body case on `/products` is `TC-CAT`, an order case `TC-CHK`, an NFR case the area of the page it measures. No area code is added to `CLAUDE.md`.
3. **The AI drafts; I read and decide.** The AI commits its draft of a task so that the first draft stays in Git. A deliverable is final only when I have read it and its decisions carry the status "confirmed by me" in the logs.
4. **Known differences.** An assertion states what the SRS requires. Where the app is already known to differ, the test follows strategy section 5 (tag `@known-defect`, D-number).
5. **A new difference** that is not among the 34 possible defects: (a) the test stays red and unchanged; (b) the AI drafts a row for SRS 7.1 with the evidence; (c) I confirm its class; (d) the SRS gets version + 0.1 and the row its D-number; (e) only then the test gets its mark, and the counts of section 5.3 and E7 are updated. Until (c) the run is red.

## 4. Test levels and types

Spec files are named `<area>.<level>.spec.js`, with a topic where a file would grow past about 30 tests (`auth-register.api.spec.js`). The areas are `auth`, `catalog`, `product`, `cart`, `checkout`, `account`, `contact`, `admin`.

| Level or type | Playwright project | Engines | Files | Strategy |
| ----- | ----- | ----- | ----- | ----- |
| API tests | `api` | None (HTTP only) | `tests/api/<area>*.api.spec.js` | Section 4, row 1 |
| UI functional tests | `chromium`; tests tagged `@P1` also `firefox`, `webkit`, except those tagged `@chromium-only` | Chromium, Firefox, WebKit at 1366 × 900 pixels | `tests/ui/<area>*.ui.spec.js` | Rows 2 and 7 |
| End-to-end journey | As UI, tagged `@P1` | 3 engines | `tests/ui/checkout-journey.ui.spec.js` | Row 3 |
| Data isolation (NFR-06) | `api`, tag `@isolation` | — | In `account.api`, `contact.api` and `admin.api` | Section 4.2 |
| Transport (NFR-03) | `api`; 1 assertion in the journey | — | `tests/api/catalog.api.spec.js`, the journey | Row 5 |
| Accessibility | `chromium`, tag `@a11y` | Chromium | `tests/ui/accessibility.ui.spec.js` (10 cases from 5 areas) | Row 6 |
| Long-running session tests | `slow` | Chromium for the 2 UI cases | `tests/api/auth.slow.spec.js`, `tests/ui/auth.slow.spec.js` | Row 8 |
| Timing checks | `timing` | Chromium for the UI case | `tests/api/catalog.timing.spec.js`, `tests/ui/catalog.timing.spec.js` | Row 9 |
| Login once | `setup` | Chromium | `tests/ui/auth.setup.js` | ADR 0002, decision 2 |
| Manual checks | — | Chromium; for API-21 a saved script in `docs/evidence/tools/` | Cases with "Manual" in the CSV | Row 10 |
| Suite against the buggy version | `api` and `chromium`, started with `TARGET=buggy` | Chromium | The same files | Row 11 |
| Exploratory sessions | — | Chromium | 1 note file per session in `docs/evidence/` | Row 11 |
| Reviews | — | — | `docs/reviews/` | Row 12 |

The run against the buggy version (task B9) starts only when the buggy URLs answer 200, the project account can be registered there and the admin login answers 200. It follows the same data rules. A test that passes on the last recorded run of the normal version and fails there is a defect candidate; a known-defect test that passes there is noted, not counted as a failure.

## 5. Test inventory

The inventory is the file `docs/10-test-cases.csv`. The tables below are the output of `node docs/evidence/tools/trace-check.js --plan` on 2026-12-26; they replace the estimates of plan v1.0 and the planned amounts of strategy v2.0 (sections 3.5, 4 and 5). The test cases use the values of strategy 4.1; the 2 places where they leave a value out, and why, are in `docs/10-test-design.md`.

### 5.1 Build waves

| Wave | Content | Cases | API | UI |
| ----- | ----- | ----- | ----- | ----- |
| 1 | Every case of a P1 requirement, and every known-defect case whose D-number a P1 risk of strategy 3.2 cites | 178 | 120 | 58 |
| 2 | The other cases to automate: P2 requirements and NFR measures | 156 | 72 | 84 |
| — | Manual checks | 18 | 1 | 17 |

Wave 1 is written first, in the order of the risks of strategy 3.2, and is more than the minimum of the brief (30 API and 40 UI tests). Wave 2 follows in the order of the areas. When time runs out, cases are cut from wave 2 only; every cut case keeps "No" in the column "Automated" and is listed in the test summary with its requirement.

### 5.2 Cases per area and level

| Area | Level | Cases to automate | Wave 1 | Wave 2 | Of these P1 | Known defect | Manual checks |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| AUTH | API | 49 | 37 | 12 | 28 | 11 | 0 |
| AUTH | UI | 27 | 15 | 12 | 14 | 2 | 1 |
| CAT | API | 27 | 14 | 13 | 13 | 5 | 0 |
| CAT | UI | 22 | 9 | 13 | 9 | 1 | 6 |
| PROD | API | 1 | 1 | 0 | 1 | 0 | 0 |
| PROD | UI | 13 | 2 | 11 | 2 | 0 | 2 |
| CART | API | 16 | 5 | 11 | 3 | 2 | 0 |
| CART | UI | 11 | 5 | 6 | 5 | 0 | 1 |
| CHK | API | 29 | 22 | 7 | 16 | 12 | 1 |
| CHK | UI | 30 | 17 | 13 | 15 | 4 | 0 |
| ACC | API | 26 | 13 | 13 | 10 | 5 | 0 |
| ACC | UI | 13 | 3 | 10 | 3 | 1 | 2 |
| CON | API | 15 | 5 | 10 | 5 | 4 | 0 |
| CON | UI | 6 | 0 | 6 | 0 | 1 | 2 |
| ADM | API | 29 | 23 | 6 | 23 | 8 | 0 |
| ADM | UI | 20 | 7 | 13 | 7 | 2 | 3 |
| **All** | API | 192 | 120 | 72 | 99 | 47 | 1 |
| **All** | UI | 142 | 58 | 84 | 55 | 11 | 17 |
| **All** | Both | 334 | 178 | 156 | 154 | 58 | 18 |

What each case covers, its data and its expected result are in the CSV; the cases of one requirement are listed by `trace-check.js --counts`.

### 5.3 Totals

| Measure | Planned | Minimum of the brief |
| ----- | ----- | ----- |
| Test cases | 352: 334 to automate, 18 manual checks | 80 |
| API tests | 192: 190 in `api`, 1 in `slow`, 1 in `timing` | 30 |
| UI tests | 142: 139 in `chromium`, 2 in `slow`, 1 in `timing` | 40 |
| Test executions of one full run | 190 `api` + 139 `chromium` + 53 `firefox` + 53 `webkit` + 3 `slow` + 2 `timing` = 440 | — |
| Known-defect cases | 58 automated (47 API, 11 UI), covering 33 of the 34 possible defects; D29 is a manual check. Counted per execution of a full run: 66, because 4 of them are `@P1` UI tests that run on 3 engines | — |
| P1 requirements with at least 1 case to automate | 42 of 42 (E2) | 100 percent |
| P2 requirements with at least 1 case to automate | 50 of 50. For 2 of them the automated cases cover a part of the criteria only: FR-ADM-04 (the product list; adding a product would show in the shared catalog) and FR-ADM-10 (form fields, the mask, delete through the API; saving the Add User form was never tried, SRS Q20, and is 1 step of exploratory charter 4) | — |
| P3 requirements with a manual check | 16 of 16 | — |
| NFR measures planned | 15 of 15: 13 automated, NFR-11 and NFR-15 manual | — |
| End-to-end journey; data-isolation cases; accessibility cases | 1 on 3 engines; 10; 10 (5 pages for NFR-08, 5 forms for NFR-09) | 1; 1; 1 |
| Cross-browser (NFR-10) | 53 `@P1` UI cases on Chromium, Firefox and WebKit; 2 `@P1` cases that place an order (`@chromium-only`) on Chromium only | P1 UI tests on 3 engines |

Not covered by an automated case and not a manual check: moving the price slider of FR-CAT-10 (no locator of its handles is recorded; the default range and the API filter are covered).

### 5.4 When this plan gets a new version

A total of section 5.3 changes by more than 10 percent, or any number of the data table in section 6.1 changes. Review round TC-R1 (task B4) is expected to change single cases; the script output in the execution report is then the valid count.

### 5.5 What was built (v1.2)

| Item | Planned in v1.1 | Built | Note |
| ----- | ----- | ----- | ----- |
| Test cases designed | 352 | 358 | After review TC-R1: 8 added, 2 withdrawn |
| Automated tests | 334 (192 API, 142 UI) | 89 (49 API, 40 UI) | Minimum of the brief: 30 API, 40 UI. Every one of the 42 P1 requirements has at least 1 automated test; the other 251 cases stay designed and are marked "No" in the column "Automated" |
| Playwright projects | 7 (with `slow` and `timing`) | 5 (`setup`, `api`, `chromium`, `firefox`, `webkit`) | The 3 `slow` and 2 `timing` cases are not automated |
| P1 UI tests on 3 engines | 53 per engine | 34 per engine | Tests that leave an order are tagged `@chromium-only`, except the journey |
| Orders left by 1 full run | 25 planned per hour | 8 (3 API, 3 Chromium, 1 Firefox, 1 WebKit) | Inside the budget of section 6.1 |
| CI configuration | 10 secrets | 6 secrets and 4 public URLs as plain values | The URLs are not secret |
| Scan of the report before upload (`secret-scan.js`) | Planned | Not built | The workflow scans the tracked files only; no trace, video or screenshot is made on CI |

The requirements that have test cases but no automated test are listed in `docs/13-traceability.md` with the status "Not automated".

## 6. Environments

| Item | Local | CI |
| ----- | ----- | ----- |
| Machine | Windows 11 Pro | GitHub Actions, `ubuntu-latest` `[verify in task B7]` |
| Node | 24.16.0 | 24, fixed in the workflow |
| Playwright | 1.66.1 (from `package-lock.json`) | Same, by `npm ci` |
| Engines | Chromium 161, Firefox 162, WebKit 27.2 | Installed by `npx playwright install --with-deps`; whether all 3 start on the runner is not known `[verify in task B7]` |
| Viewport | 1366 × 900 pixels | Same |
| Workers | At most 4 | At most 4 |
| Retries | 0 | 1; 0 for tests tagged `@known-defect` |
| Failure evidence | Trace, screenshot and video kept on failure, on the machine only | Screenshot only; nothing for the admin UI tests and the tests that type a password (section 12) |
| Configuration | `.env` (10 variables, see `.env.example`) | GitHub Secrets with the same 10 names |

**The 3 recorded runs of task B8** are CI runs started by hand (`workflow_dispatch`), so that "passed only on a retry" (X7) and the run time on CI (X10) can be measured. Fallback when no repository exists or the runner is challenged by Cloudflare (strategy TR-06): 3 local runs with `--retries=1`, recorded as local runs in the execution report; the test summary then states that the brief's "CI pipeline is green on the last commit" is not shown.

| Environment fact | Consequence for the plan |
| ----- | ----- |
| The application is a public demo shared with other users | Own data only; expected values are computed at run time |
| The database is reset about every hour, shortly after the full hour (seen at 17 and 19 seconds past the hour) | E9: a full run starts no later than 60 minutes minus its measured time minus 5 minutes after the full hour; until the time is measured, no later than minute 30. A single file starts no later than minute 55. Setup registers the project account again when its login answers 401 |
| A token lives 300 seconds | A stored login is used for at most 200 seconds (ADR 0002, open decision O-1) |
| Orders, messages and some users cannot be deleted | Data budget below |

### 6.1 Accounts and test data

| Account | Used for | Created by |
| ----- | ----- | ----- |
| Project customer account (`USER_EMAIL`) | Form login; signed-in UI tests; owner in the isolation cases; owner of the orders of the order cases | Setup, through `POST /users/register`, when it does not exist |
| Throwaway customers (`qa…@example.com`) | Every case that can damage an account (wrong password, lock, disable, password change, forgot password, profile update), customer B, the journey, senders of contact messages | The test, through the API; deleted in teardown by the admin |
| Demo admin (`ADMIN_EMAIL`) | Admin UI tests on records the run created; teardown | Exists in the demo; never changed |

Rules for data that cannot be removed:

1. **Budget per hour.** Between two resets all runs together (full runs and the single-file runs of task B6) leave at most 30 orders, 10 messages and 6 users. The fixtures count what they create in a file outside Git that is kept until the admin record's `created_at` changes. A run that would pass a budget stops before it writes (S5).
2. **Shared record per file (open decision O-3).** A case that only reads an order or a message, or that reads its state right before it acts and asserts only its own change, uses 1 record made once for its test file. 17 cases share an order and 6 a message. This departs from "each test creates the data it needs" in `CLAUDE.md`; the reason is rule 1. No case depends on the result of another case.
3. **Own record.** A case whose result would be changed by another case creates its own order. The column "Data left" of the CSV names what each case leaves.
4. **Invoices of refused orders (D36).** The owner is the project account, which other workers use at the same time, so a count of its invoices proves nothing. Each of the 2 cases sends a billing street with its own unique marker and looks for that street in the owner's invoices. The invoices left in task A7 kept the state and postal code of the request (`verify-invoices-after.txt`); whether the street is kept is checked first `[verify in task B6]`. If it is not, both cases use 1 throwaway owner (1 more user that cannot be deleted).
5. A customer who only sent a contact message can be deleted (204, `message-user-delete-check-output.txt`); the message stays.

Data left in the shared demo by 1 full run plus the manual checks, from the column "Data left":

| Left behind | Planned | Budget per hour |
| ----- | ----- | ----- |
| Orders | 25: wave 1 16; wave 2 1; manual checks 2; shared orders 6 (1 each for `account.api`, `admin.api`, `admin.ui`, and 1 per engine for `account.ui`, whose `@P1` case runs on 3 engines) | 30 |
| Contact messages | 7: wave 2 6; 1 shared message for `contact.api` | 10 |
| Users that cannot be deleted | 5: the journey user on 3 engines 3; the user of the 409 case 1; customer B after the reply case 1 | 6 |
| Throwaway users, carts, favourites, brands, categories | 0: deleted in teardown | 0 |

A worker that Playwright starts again after an unexpected failure makes its file's shared record again: each such failure can add 1 order. With 5 orders of room, a run with more than 5 unexpected failures in those files reaches the budget and stops, which is also the point where the run should be read before it is repeated.

## 7. Schedule

The deadline is set by the instructor and is not known to the AI `[verify: date from the class group]`. The schedule is given in working days after the start of Part B. "Hours of the brief" are the brief's numbers, which are written for 70 tests. "Estimate" is the AI's estimate for this plan's inventory and is not measured: the limit is my reading time and the run time against the shared demo (at most 2 full runs per hour), not the time to type.

| Day | Task | Hours of the brief | Estimate (hours) | Needs | Done when |
| ----- | ----- | ----- | ----- | ----- | ----- |
| 1 | B1 Test plan and its review | 2 | 3 | Strategy | Plan v1.1 committed; every finding of PLAN-R1 has my decision in the log (decision status "confirmed by me") |
| 1 | B2 Acceptance scenarios | 2 | 2 | SRS v1.4 | 92 of 92 P1 and P2 requirements have a scenario; `feature-check.js` passes |
| 2 | B3 Test cases | 3 | 4 | B2 | 1 case per planned test and per manual check; all 4 techniques; E1 and E2 hold; `trace-check.js` passes |
| 2 | B4 Review TC-R1 | 1 | 2 | B3 | Every finding has my decision in the log; the CSV is changed and the check passes |
| 2 | B5 Framework | 2 | 3 | ADRs; O-1, O-2, O-3 and S-1 decided, or the framework follows the proposed wording and says so | The 3 smoke tests pass (E6) |
| 3 and 4 | B6 Automated tests, wave 1 | 5 | 6 | B3, B5 | The 178 cases of wave 1 have "Yes" in "Automated" and an entry in "Shown to fail" |
| 4 and 5 | B6 Automated tests, wave 2 | — | 5 | Wave 1 | The 156 cases of wave 2 are automated, or the cut cases are listed |
| 5 | B7 CI | 1 | 1 | B6, a GitHub repository | A run on a push is green; the 10 secrets are set; the HTML and JSON reports are uploaded; `secret-scan.js` reports 0 hits (X11) |
| 5 | My confirmations: 140 review findings, 34 possible defects, O-1 to O-3, S-1 | — | 3 | — | E7 and E8 hold |
| 6 | B8 3 recorded runs and flaky analysis | 1.5 | 2.5 | B6, B7 or the fallback of section 6, E1 to E9 | Execution report with 3 valid runs; run time measured against X10 |
| 6 | Manual checks (step 8a) | — | 1.5 | The normal version | 18 of 18 cases have a result and a date in the CSV |
| 6 | B9 Defects from the buggy version | 1.5 | 3 | B6, a GitHub repository or `docs/defects/` | At least 5 defects reported with evidence; defect summary |
| 7 | B10 Traceability matrix | 1 | 1 | B8 | X1 to X4 computed by the script; 100 percent of P1 |
| 7 | B11 Test summary, README, video | 2 | 2 | B8 to B10 | Go or no-go by strategy 8.4; reflection with at least 5 examples where the AI was wrong; video link in the README |
| | **Total** | **22** | **39** | | |

Milestones: M1 test design done (B4, end of day 2); M2 wave 1 complete (day 4); M3 execution recorded (B8, day 6); M4 submission (B11, day 7). If the deadline allows fewer days, wave 2 is cut first (section 5.1), then the exploratory sessions of charters 3 and 4.

## 8. Roles

This is an individual project.

| Role | Who | Does | Does not |
| ----- | ----- | ----- | ----- |
| Test manager, test analyst, automation engineer | I, the author | Decide every review finding and every possible defect; read every AI output and confirm it; repeat every manual check and every defect of the buggy version by hand before it counts; create the GitHub repository, its secrets and the issues; record the video | — |
| AI assistant | Claude Code, model `claude-fable-5-2` | Drafts documents, scenarios, test cases and test code; runs the scripts, the suite and the first pass of the manual checks and sessions, and records the evidence; proposes decisions with reasons | Decide a finding; change the demo accounts; put a secret in a file |
| AI reviewer | `qa-reviewer` agent in a fresh context | Reviews an artefact and saves numbered findings | Edit an artefact; decide |
| Instructor | — | Sets the deadline; grades | — |

## 9. Entry, suspension and exit criteria

The criteria are those of strategy section 8. This plan adds when each set applies.

| Activity | May start when | Stops when |
| ----- | ----- | ----- |
| Test design (B2 to B4) | The strategy exists | Exit: E1 and E2 hold (`trace-check.js`) and every finding of TC-R1 has my decision |
| Test development runs (B5, B6): single files, for writing and proving tests | E3, E4, E5 and E9 hold; the hourly budget of section 6.1 has room | Suspension S1 to S5 |
| Recorded test execution (B8): the 3 full runs that count | E1 to E9 hold, including my decisions (E7, and E8 for all 5 review rounds) | Suspension S1 to S5; exit X1 to X12 |
| Manual checks (step 8a) | E3 and E4 hold | 18 of 18 results recorded |
| Suite against the buggy version, then exploratory sessions (B9) | The suite exists; the entry checks of section 4 hold on the buggy URLs | The suite run is read and 2 sessions of 45 minutes (charters 1 and 2) are done. With fewer than 5 confirmed defects, charter 3 and then charter 4 follow; with fewer than 5 after all 4, this is reported as it is |

**Decision S-1** (how known failures are marked) is mine and is due before task B5 (strategy section 12). The framework does not depend on it: a known defect is marked through 1 helper in `src/fixtures/`, and the option is 1 setting. Until I decide, the setting is option A (`test.fail()` plus the separate count). What option B (plain red tests) would cost in this plan: on CI every known-defect test would be retried, which repeats what these tests leave behind (9 more orders, 2 more messages, 1 more user by the reviewer's count), so retries are 0 for tests tagged `@known-defect` under either option; the run would be red on every commit, against the brief's "green on the last commit".

## 10. Risks of the project and responses

The risks to the testing itself (environment, data, AI errors) are TR-01 to TR-10 in strategy section 10. This plan adds the risks to the schedule and the deliverables. Scale: likelihood 1 (not expected), 2 (possible), 3 (seen or certain); effect 1 (a task takes longer), 2 (a deliverable is weaker), 3 (a deliverable or a minimum of the brief is missed). Ordered by score.

| ID | Risk | Likelihood | Effect | Score | Response |
| ----- | ----- | ----- | ----- | ----- | ----- |
| PR-02 | My confirmations are behind: 140 review findings, 34 possible defects, O-1 to O-3 and S-1 wait for me (E7, E8) | 3 (seen: every round has the status "drafted by the AI") | 3 (the recorded execution cannot start by its own entry criteria) | 9 | A schedule row of 3 hours; one list of what waits for me at the end of the usage log; development runs do not wait |
| PR-03 | No GitHub repository exists yet | 3 (seen) | 3 (B7, the issues of B9 and "green on the last commit" cannot be shown) | 9 | The workflow file is written and checked for syntax locally; issues are drafted as files in `docs/defects/`; the fallback of section 6 for B8 |
| PR-01 | The deadline is not known to the AI, so the 7 days may not fit | 2 | 3 | 6 | Wave 1 first; cuts from wave 2 only, then charters 3 and 4 |
| PR-09 | New possible defects appear while the tests are written (accessibility is not measured; admin functions were never tried, R-17, R-18) | 3 (expected by the strategy) | 2 (time in B6 and B8; SRS, E7 and the counts change) | 6 | The steps of section 3, rule 5; the time is inside the estimates of B6 |
| PR-06 | One person: nobody else reads the work | 3 (certain) | 2 | 6 | The AI reviewer in a fresh context; the "Shown to fail" proof; the checks by script |
| PR-08 | The AI loses its context between sessions | 3 (certain) | 2 (rules or facts are forgotten or invented) | 6 | `CLAUDE.md`, the saved prompts, the logs, the evidence files and the check scripts carry the state |
| PR-04 | 440 test executions take longer than X10 allows, or load the shared demo | 2 (not measured) | 2 (a run crosses the reset, or other users are disturbed) | 4 | Measured in B6 after wave 1; then, in this order: 3 workers instead of 4; the `@P1` known-defect UI tests on Chromium only; wave 2 UI cases cut. At most 2 full runs per hour |
| PR-05 | The buggy version is reset, changed or not reachable during B9, or shows fewer than 5 defects | 2 | 2 | 4 | The suite run comes first and saves its report; every defect is saved with a masked screenshot at once; the stop rule of section 9 |
| PR-07 | The commits carry the Git identity of the machine, not my name (`git log --format=%an`) | 3 (seen) | 1 | 3 | I set `user.name` and `user.email` before the next commit, or state it in the README |

## 11. Deliverables

| Task | Deliverable | State |
| ----- | ----- | ----- |
| B1 | `docs/08-test-plan.md`; round PLAN-R1 | This file |
| B2 | `docs/09-acceptance/*.feature`; `docs/evidence/tools/feature-check.js` | Committed |
| B3 | `docs/10-test-cases.csv`; `docs/10-test-design.md`; `docs/evidence/tools/trace-check.js` (E1, E2, the numbers of this plan) | In work |
| B4 | Round TC-R1 in `docs/00-ai-review-log.md` | Planned |
| B5 | `playwright.config.js` (7 projects, `TARGET` switch, `json` reporter, CI evidence rule); `src/pages/`, `src/api/`, `src/fixtures/` (known-defect helper, data budget counter, counter of 5xx answers and challenge pages for S1); `tests/ui/auth.setup.js` | Planned |
| B6 | `tests/api/`, `tests/ui/` | Planned |
| B7 | `.github/workflows/tests.yml` (HTML and JSON report as artifacts); `docs/evidence/tools/secret-scan.js` (commits and the report folder) | Planned |
| B8 | `docs/11-execution-report.md`; `docs/evidence/tools/known-defects-report.js`; results of the manual checks in the CSV | Planned |
| B9 | GitHub Issues `BUG-nn`, or `docs/defects/BUG-nn.md` until a repository exists; `docs/12-defect-summary.md`; 1 note file per session | Planned |
| B10 | `docs/13-traceability.md`; `trace-check.js` extended to the JSON report | Planned |
| B11 | `docs/14-test-summary.md`; `README.md`; a video of 5 minutes | Planned |
| Every task | A row in `docs/00-ai-usage-log.md`, which ends with the list of what waits for me; the prompt in `docs/prompts/`; 1 commit | Ongoing |

## 12. Reporting

| Report | When | Content |
| ----- | ----- | ----- |
| Playwright HTML and JSON report | Every run | Result per test and project; the build read from the page title and the footer |
| Known-defect count | Every recorded run | Tests "failed, known defect" with their D-numbers, from the JSON report: per test case and per execution |
| Execution report | After the 3 recorded runs | Result per SRS ID; flaky tests; run time; data left in the demo; where the runs were made |
| Defect summary | After B9 | Defects with severity, SRS ID and issue link |
| Test summary | End | Coverage, results, open defects, cut cases, risks, go or no-go |

Rules for failure evidence that leaves the machine (CI artifacts, issue attachments):

- No trace and no video on CI. A trace stores the values a test types and the network traffic with its tokens `[verify in task B5 on the installed version]`.
- Screenshots on failure, but none for the tests that type a password and none for the admin UI tests, whose pages show other users' names, emails and addresses.
- `secret-scan.js` reads the report folder before the upload; the upload step is skipped when it has a hit.
- A screenshot attached to an issue is masked as in task A2 (emails, names of other users).

## 13. Open points

| # | Point | Closed in |
| - | ----- | ----- |
| 1 | The deadline, and with it the calendar dates of section 7 | By me |
| 2 | Decision S-1; O-1 (stored login of at most 200 seconds), O-2 (the lock-out test locks its own throwaway user), O-3 (shared order or message per file): departures from `CLAUDE.md`, ADR 0002 section 6 | By me, before task B5; until then the framework follows the proposed wording |
| 3 | My confirmations (E7: 34 possible defects; E8: 5 review rounds) | Before task B8 |
| 4 | The GitHub repository | Before tasks B7 and B9 |
| 5 | Run time of the full suite against X10, and with it the start minute of E9 | Task B6, after wave 1 |
| 6 | Whether the runner is `ubuntu-latest`, whether the 3 engines start on it, and whether Cloudflare challenges it (strategy open point 3) | Task B7 |
| 7 | The version of the buggy app | Task B9 |
| 8 | Whether the reset runs every hour on every day (strategy open point 5) | Execution report, task B8 |
| 9 | The number of accessibility violations is not known, so the result of the 10 accessibility cases is open | Task B6 |
| 10 | Whether the invoice left by a refused order keeps the billing street (section 6.1, rule 4) | Task B6 |
| 11 | What a trace of the installed Playwright version stores (section 12) | Task B5 |
