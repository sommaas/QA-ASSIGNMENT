# Toolshop — Test plan v1.0

| Item | Value |
| ----- | ----- |
| Version | 1.0 — the AI's first draft, before its review (round PLAN-R1) |
| Date | 2026-12-26 |
| Based on | `docs/01-srs.md` v1.4, `docs/07-qa-strategy.md` v2.0, `docs/05-adr/0001-framework.md` v1.1, `docs/05-adr/0002-test-data-and-auth.md` v1.2, the brief (tasks B1 to B11) |
| Status | Draft. Not yet reviewed, not yet confirmed by me |

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First draft by the AI | Task B1, `docs/prompts/11-test-plan.md` |

## 1. Purpose and references

The QA strategy says what is tested and how deeply. This plan says which tests are written, in which files, in what order, by whom, in which environment, and what is delivered. Where the strategy already fixes a rule, this plan names the section and does not repeat it.

| Reference | Used for |
| ----- | ----- |
| `docs/01-srs.md` v1.4 | 123 requirements: 42 P1, 50 P2, 16 P3, 15 NFR; 34 possible defects of the normal version (section 7.1) |
| `docs/07-qa-strategy.md` v2.0 | Risks R-01 to R-25, test mix, techniques, known-defect rule, entry, suspension and exit criteria |
| ADR 0001, ADR 0002 | Tool, projects, timeouts, accounts, session, test data |
| `docs/04-interfaces.md` v1.1 | Request and answer shapes for the API tests |
| The brief | Tasks B1 to B11 and their minimums |

## 2. Test items and scope

| Test item | Version | Address |
| ----- | ----- | ----- |
| Toolshop web UI, normal version | "v5.0" in the page title on 2026-12-26 | `BASE_URL` |
| Toolshop REST API, normal version | Spec saved in `docs/evidence/openapi.json` (88 operations) | `API_URL` |
| Toolshop, buggy version (UI and API) | Not recorded yet `[verify in task B9]` | `BUGGY_BASE_URL`, `BUGGY_API_URL` |

In scope and out of scope are those of strategy sections 2.1 and 2.2. This plan adds nothing to either list. Summary of what is **not** tested: everything SRS 1.2 excludes, load tests, forgot password on a real account, creating a product with no token, deleting a brand or category that still has products, mobile viewports.

## 3. Approach

| Step | What happens | Input | Output | Task |
| ----- | ----- | ----- | ----- | ----- |
| 1 | Acceptance scenarios in Gherkin, 1 feature file per area, each scenario tagged with its SRS ID | SRS | `docs/09-acceptance/*.feature` | B2 |
| 2 | Test cases derived from the scenarios with the techniques of strategy 4.1 | Scenarios | `docs/10-test-cases.csv` | B3 |
| 3 | AI review of the test cases, my decisions | Test cases | Round TC-R1 in the review log | B4 |
| 4 | Framework: configuration, page objects, API client, fixtures, auth setup | ADRs | `playwright.config.js`, `src/` | B5 |
| 5 | Automated tests written from the test cases, P1 risks first, in the order of strategy 3.2 | Test cases | `tests/api/`, `tests/ui/` | B6 |
| 6 | Each new test is shown to fail (strategy section 6) before it is committed | Test | Column "Shown to fail" of the CSV | B6 |
| 7 | CI workflow | Suite | `.github/workflows/tests.yml` | B7 |
| 8 | 3 recorded full runs, flaky analysis | Suite | `docs/11-execution-report.md` | B8 |
| 9 | 4 exploratory sessions on the buggy version, and the suite run against it | Charters of strategy section 4 | GitHub Issues, `docs/12-defect-summary.md` | B9 |
| 10 | Traceability matrix built by a script from the SRS, the feature files, the CSV and the JSON report | All of the above | `docs/13-traceability.md` | B10 |
| 11 | Test summary with the go or no-go rule of strategy 8.4 | Reports | `docs/14-test-summary.md`, README | B11 |

Rules that hold in every step:

- The chain SRS ID → scenario → test case → automated test is kept by the IDs: a scenario carries the tag `@FR-AUTH-08`, a test case the column "SRS ID", a test title the form `TC-AUTH-001 FR-AUTH-08 <what> @P1 @smoke`.
- The AI drafts; I read and decide. A test is committed only after I read it.
- An assertion states what the SRS requires. Where the app is already known to differ, the test follows strategy section 5 (tag `@known-defect`, D-number).
- A test that disagrees with the app in a way that is not on the list of 34 possible defects is not changed: it is reported to me as a new possible defect first.

## 4. Test levels and types

| Level or type | Playwright project | Engines | Files | Strategy |
| ----- | ----- | ----- | ----- | ----- |
| API tests | `api` | None (HTTP only) | `tests/api/*.api.spec.js` | Section 4, row 1 |
| UI functional tests | `chromium`; tests tagged `@P1` also `firefox`, `webkit` | Chromium, Firefox, WebKit at 1366 × 900 pixels | `tests/ui/*.ui.spec.js` | Rows 2 and 7 |
| End-to-end journey | As UI | 3 engines | `tests/ui/journey.ui.spec.js` | Row 3 |
| Data isolation | `api` | — | `tests/api/isolation.api.spec.js` | Section 4.2 |
| Accessibility | `chromium` | Chromium | `tests/ui/accessibility.ui.spec.js` | Row 6 |
| Long-running session tests | `slow` | Chromium | `tests/api/*.slow.spec.js`, `tests/ui/*.slow.spec.js` | Row 8 |
| Timing checks | `timing` | Chromium | `tests/api/*.timing.spec.js`, `tests/ui/*.timing.spec.js` | Row 9 |
| Login once | `setup` | Chromium | `tests/ui/auth.setup.js` | ADR 0002, decision 2 |
| Manual checks | — | Chromium | Rows of type "manual" in the CSV | Row 10 |
| Exploratory sessions | — | Chromium | Notes in `docs/evidence/` | Row 11 |
| Reviews | — | — | `docs/reviews/` | Row 12 |

## 5. Test inventory

This is the list that replaces the planning numbers of strategy 3.5 (strategy open point 6). The strategy counted a table-driven group as 1 test; this plan counts tests the way Playwright reports them, 1 per row of a table, so the numbers are higher. "Known defect" counts tests expected to fail on the normal version, with their D-numbers.

### 5.1 API tests (project `api`)

| # | File | SRS IDs | What the tests cover | Tests | Known defect |
| - | ----- | ----- | ----- | ----- | ----- |
| 1 | `login.api.spec.js` | API-01, API-02, API-04, API-07, FR-AUTH-11, FR-AUTH-16, NFR-05, NFR-07 | Valid login; wrong password, unknown email, empty body; no token and malformed token on 5 endpoints; logout; lock after 3 failures and reset by a success; disabled account | 10 | 0 |
| 2 | `register.api.spec.js` | API-03, FR-AUTH-03, FR-AUTH-04, FR-AUTH-05, FR-AUTH-06, FR-AUTH-07, NFR-04 | Valid body; empty body; duplicate email; first name 40 and 41 characters; 5 password rows; leaked password; 6 age rows; malformed email | 18 | 4 (D2, D21, D22, D23) |
| 3 | `password-reset.api.spec.js` | FR-AUTH-13, NFR-07 | Same answer for a registered and an unknown email; the old password still logs in after a request (throwaway user) | 2 | 2 (D5, D15) |
| 4 | `products.api.spec.js` | API-08, API-09, API-10, FR-CAT-03, FR-CAT-10 | Paging fields, page 2, page beyond the last; product by ID, unknown ID; 6 search rows with the computed oracle, empty `q`; category, brand, inclusive price range, 2 sorts, unknown sort, `QUERY` method | 18 | 2 (D18) |
| 5 | `carts.api.spec.js` | API-11, API-12, FR-CART-02 | Cart life cycle; same product twice; quantity 0, 1, 99, 100 and 1.5; unknown cart; 99 then 1; out-of-stock product | 11 | 2 (D30, D31) |
| 6 | `orders.api.spec.js` | API-13, NFR-13 | Valid order with totals; no token; 6 missing fields; unknown payment method; address not from the lookup; unknown cart; no postal code, no state; empty cart; same cart twice; card with empty details | 16 | 6 (D34, D35, D36, D37) |
| 7 | `payment.api.spec.js` | API-19 | Valid details for each of the 5 methods; invalid card number; expiry in the past; empty body; unknown method; 7 installments | 10 | 3 (D4, D38) |
| 8 | `isolation.api.spec.js` | NFR-06, API-14, API-15, API-16, API-17, API-22 | The 6 groups of cross-user requests of strategy 4.2, 1 test per request that has its own expected answer | 9 | 6 (D40, D41, D42, D43) |
| 9 | `access-control.api.spec.js` | API-05, API-15, API-20, API-22 | Customer token on 2 admin endpoints; brand and category writes with no token and with a customer token; delete of an own brand with no token, customer token, admin token; order status outside the list; status message of 4, 5, 50, 51 characters; own `role` change gives no admin rights | 15 | 3 (D44, D20) |
| 10 | `errors.api.spec.js` | API-18, API-06, FR-ACC-03 | 404, 405, 401 and 403 bodies; refresh gives a new token and ends the old one; refresh with no token; profile update with an email that is taken | 7 | 2 (D24, D25) |
| 11 | `transport.api.spec.js` | NFR-03 | `http://` on the API and on the UI → 301 or 308 | 2 | 1 (D47) |
| 12 | `account.api.spec.js` | API-15, API-16, FR-ACC-03, FR-ACC-04, FR-ACC-05 | Own record read and update; first name 40, 41, last name 20, 21, phone 24, 25 characters, empty first name; favourite add, list, delete, duplicate; password change with a wrong current password, a valid change, a differing confirmation | 14 | 0 |
| 13 | `contact.api.spec.js` | API-17 | Customer message of 50 characters; guest message of 250 characters with a subject of 120; missing subject, missing message; 49 and 251 characters; subject of 121; guest without email; own list; no token | 10 | 2 (D3, D45) |
| | **Total** | | | **142** | **33** |

### 5.2 UI tests (project `chromium`; `@P1` tests also on `firefox` and `webkit`)

| # | File | SRS IDs | What the tests cover | Tests | Of these `@P1` | Known defect |
| - | ----- | ----- | ----- | ----- | ----- | ----- |
| 1 | `register.ui.spec.js` | FR-AUTH-01, FR-AUTH-02, FR-AUTH-03, FR-AUTH-05, FR-AUTH-07 | Valid registration ends on `/auth/login` and the account logs in; 12 required-field messages; password message names 8 characters; under-age message; "Email format is invalid" | 5 | 3 | 1 (D1) |
| 2 | `login.ui.spec.js` | FR-AUTH-08, FR-AUTH-09, FR-AUTH-10, FR-AUTH-12, FR-AUTH-13, FR-AUTH-14, FR-AUTH-15 | Form login; wrong password; unknown email; field validation; sign out; "Email is required" on forgot password; 6 guest redirects; admin lands on the dashboard | 8 | 6 | 0 |
| 3 | `catalog.ui.spec.js` | FR-CAT-01 to FR-CAT-09, FR-CAT-12, FR-CAT-14 | 9 cards with name, price, badge; paging; search caption, count and names; search completeness; no match; reset; sort by name and by price; category and parent category; brand with category; category page; out-of-stock label | 13 | 6 | 1 (D18) |
| 4 | `product.ui.spec.js` | FR-PROD-01, FR-PROD-02, FR-PROD-04, FR-PROD-05, FR-PROD-06 | Details equal the API; quantity buttons at 1 and 99; typed 100, 0; out-of-stock controls disabled; favourite as customer; favourite as guest | 6 | 2 | 0 |
| 5 | `cart.ui.spec.js` | FR-CART-01, FR-CART-03 to FR-CART-07, NFR-13, NFR-14 | Add with message and badge; lines and totals with 2 decimals; quantity change; 100 becomes 99; 0 becomes 1; remove; reload keeps the cart | 7 | 4 | 0 |
| 6 | `checkout.ui.spec.js` | FR-CHK-01 to FR-CHK-09, FR-CHK-11, NFR-14 | Guest logs in at step 2; signed-in text; billing fields required; address from profile and lookup; 5 methods; fields per method; card with empty fields; card messages; successful check; method change needs a new check; order with invoice number and empty cart; 2 clicks give 1 order | 12 | 8 (2 of them place an order and run on Chromium only) | 3 (D37, D39) |
| 7 | `journey.ui.spec.js` | FR-AUTH-08, FR-CAT-03, FR-PROD-01, FR-CART-01, FR-CART-03, FR-CHK-01 to FR-CHK-10, FR-ACC-07, NFR-03, NFR-12 | The end-to-end journey with a user registered through the API; a second test, on Chromium with the project account, counts the answers with status ≥ 500 during the journey | 2 | 1 | 1 (D24) |
| 8 | `account.ui.spec.js` | FR-ACC-01 to FR-ACC-08, NFR-14 | Overview links; profile equals `GET /users/me`; profile update; wrong current password; empty password form; favourites list and remove; invoice list; invoice details | 8 | 3 | 1 (D14) |
| 9 | `contact.ui.spec.js` | FR-CON-01, FR-CON-02, FR-CON-03, FR-CON-05 | Guest message; 5 required-field messages; 49 characters; 251 characters; the message is in the admin list | 5 | 0 | 1 (D46) |
| 10 | `admin.ui.spec.js` | FR-ADM-01 to FR-ADM-06, FR-ADM-10, NFR-04 | Guest and customer are sent to login, admin sees the page; dashboard table; brand add, rename, delete; empty brand form; product list; order status change; order details label; user list and search; Add User password field | 11 | 3 | 2 (D13, D16) |
| 11 | `accessibility.ui.spec.js` | NFR-08, NFR-09 | axe on 5 pages; rule `label` on 5 form pages | 10 | 0 | Not known: not measured yet |
| 12 | `secrets.ui.spec.js` | NFR-04 | Password inputs on Login, Register and Profile have `type="password"` | 1 | 0 | 0 |
| | **Total** | | | **88** | **36** | **10** |

### 5.3 Other projects and manual checks

| What | SRS IDs | Tests | Known defect |
| ----- | ----- | ----- | ----- |
| `slow`: token at 290 and 310 seconds and refresh with the expired token (API); "Confirm" after 320 idle seconds (UI) | API-06, NFR-05, FR-AUTH-17 | 2 | 1 (D50) |
| `timing`: 30 `GET /products` requests; 10 home-page loads | NFR-01, NFR-02 | 2 | 0 |
| Manual checks: the 16 P3 requirements, NFR-11, NFR-15 | FR-AUTH-18, FR-CAT-11, FR-CAT-13, FR-CAT-15, FR-CAT-16, FR-PROD-03, FR-PROD-07, FR-CART-08, FR-ACC-09, FR-ACC-10, FR-CON-04, FR-CON-06, FR-ADM-07, FR-ADM-08, FR-ADM-09, API-21, NFR-11, NFR-15 | 18 checks | 1 (D29) |

### 5.4 Totals

| Measure | Planned | Minimum of the brief |
| ----- | ----- | ----- |
| API tests | 142 (plus 1 in `slow`, 1 in `timing`) | 30 |
| UI tests | 88 (plus 1 in `slow`, 1 in `timing`) | 40 |
| Test executions of one full run | 234 on `api`, `chromium`, `slow`, `timing`; 68 more on `firefox` and `webkit` (34 `@P1` UI tests on 2 engines) = 302 | — |
| Known-defect tests | 44, covering 33 of the 34 possible defects; D29 is a manual check | — |
| P1 requirements with at least 1 planned automated test | 42 of 42 | 100 percent |
| P2 requirements with at least 1 planned automated test | 50 of 50 | — |
| P3 requirements with a planned manual check | 16 of 16 | — |
| NFR measures planned | 15 of 15 | — |
| End-to-end journey, data-isolation tests, accessibility tests | 1 on 3 engines; 9; 10 | 1; 1; 1 |
| Cross-browser (NFR-10) | 34 `@P1` UI tests on Chromium, Firefox and WebKit; the 2 `@P1` tests that place an order on Chromium only | P1 UI tests on 3 engines |

A number in this section may change when the test cases are written (task B3). A change of more than 10 tests in a file is a new version of this plan.

## 6. Environments

| Item | Local | CI |
| ----- | ----- | ----- |
| Machine | Windows 11 Pro | GitHub Actions, `ubuntu-latest` `[verify in task B7]` |
| Node | 24.16.0 | 20 or newer, fixed in the workflow |
| Playwright | 1.66.1 (from `package-lock.json`) | Same, by `npm ci` |
| Engines | Chromium 161, Firefox 162, WebKit 27.2 | Installed by `npx playwright install --with-deps`; whether all 3 start on the runner is not known `[verify in task B7]` |
| Viewport | 1366 × 900 pixels | Same |
| Workers | At most 4 | At most 4 |
| Retries | 0 | 1 |
| Configuration | `.env` (10 variables, see `.env.example`) | GitHub Secrets with the same 10 names |

| Environment fact | Consequence for the plan |
| ----- | ----- |
| The application is a public demo shared with other users | Own data only; expected values are computed at run time |
| The database is reset about every hour, shortly after the full hour (2 observations) | No run starts in the last 15 minutes of an hour; setup registers the project account again when its login answers 401 |
| A token lives 300 seconds | A stored login is used for at most 200 seconds (ADR 0002) |
| Orders, messages and some users cannot be deleted | Data budget below |

### 6.1 Accounts and test data

| Account | Used for | Created by |
| ----- | ----- | ----- |
| Project customer account (`USER_EMAIL`) | Form login; signed-in UI tests; owner in the isolation tests; owner of the orders of `orders.api.spec.js` | Setup, through `POST /users/register`, when it does not exist |
| Throwaway customers (`qa…@example.com`) | Every test that can damage an account (wrong password, lock, disable, password change, forgot password, profile update), customer B, the journey | The test, through the API; deleted in teardown by the admin |
| Demo admin (`ADMIN_EMAIL`) | Admin UI tests on records the run created; teardown | Exists in the demo; never changed |

Data left in the shared demo by 1 full run, against the budget of strategy 7.1:

| Left behind | Planned | Budget |
| ----- | ----- | ----- |
| Orders | 21: `orders.api` 8; checkout UI 3; journey 3; journey with the 5xx count 1; 1 order of the project account per worker that needs one for the invoice, isolation and admin tests, at most 6 | 30 |
| Contact messages | 7: `contact.api` 4; isolation 1; contact UI 2 | 10 |
| Users that cannot be deleted | 4: customer B after the reply test 1; the journey user on 3 engines 3 | 6 |
| About 40 throwaway users, carts, favourites, brands, categories | 0: deleted in teardown | 0 |

## 7. Schedule

The deadline is set by the instructor and is not known to the AI `[verify: date from the class group]`. The schedule is therefore given in working days after the start of Part B; the hours are those of the brief.

| Day | Task | Hours | Needs | Done when |
| ----- | ----- | ----- | ----- | ----- |
| 1 | B1 Test plan and its review | 2 | Strategy v2.0 | Plan v1.1 committed, round PLAN-R1 in the log |
| 1 | B2 Acceptance scenarios | 2 | SRS v1.4 | At least 30 scenarios; every P1 and P2 requirement has one |
| 2 | B3 Test cases | 3 | B2 | At least 80 cases; all 4 techniques; every P1 requirement has one (E2) |
| 2 | B4 Review TC-R1 | 1 | B3 | At least 10 findings decided |
| 2 | B5 Framework | 2 | ADRs | The 3 smoke tests pass (E6) |
| 3 | B6 Automated tests | 5 | B3, B5 | The tests of section 5 exist; each has its "Shown to fail" entry |
| 4 | B7 CI | 1 | B6, a GitHub repository | The workflow runs on a push and uploads the HTML report |
| 4 | B8 3 recorded runs and flaky analysis | 1.5 | B6, E1 to E9 | Execution report with 3 valid runs |
| 4 | B9 Defects from the buggy version | 1.5 | B6, a GitHub repository | At least 5 issues, defect summary |
| 5 | B10 Traceability matrix | 1 | B8 | 100 percent of P1 covered |
| 5 | B11 Test summary, README, video | 2 | B8 to B10 | Go or no-go by strategy 8.4; video link in the README |
| | **Total** | **22** | | |

Milestones: M1 test design done (B4, end of day 2); M2 suite complete (B6, end of day 3); M3 execution recorded (B8, day 4); M4 submission (B11, day 5).

## 8. Roles

This is an individual project.

| Role | Who | Does | Does not |
| ----- | ----- | ----- | ----- |
| Test manager, test analyst, automation engineer | I, the author | Decide every review finding and every possible defect; read every AI output before it is committed; run the manual checks and the exploratory sessions; create the GitHub repository, its secrets and the issues; record the video | — |
| AI assistant | Claude Code, model `claude-fable-5-2` | Drafts documents, scenarios, test cases and test code; runs the scripts and the suite; proposes decisions with reasons | Decide a finding; change the demo accounts; put a secret in a file |
| AI reviewer | `qa-reviewer` agent in a fresh context | Reviews an artefact and saves numbered findings | Edit an artefact; decide |
| Instructor | — | Sets the deadline; grades | — |

## 9. Entry, suspension and exit criteria

The criteria are those of strategy section 8. This plan adds when each set applies.

| Activity | May start when | Stops when |
| ----- | ----- | ----- |
| Test design (B2 to B4) | Strategy v2.0 exists | Exit: E2 holds and TC-R1 is decided |
| Test development runs (B5, B6): single files, for writing and proving tests | E3, E4, E5 and E9 hold | Suspension S1 to S5 |
| Recorded test execution (B8): the 3 full runs that count | E1 to E9 hold, including my decisions (E7, E8) | Suspension S1 to S5; exit X1 to X12 |
| Defect hunting on the buggy version (B9) | The suite exists; the buggy URLs answer 200 | 4 sessions of 45 minutes are done and at least 5 defects are reported |

Decision S-1 (how known failures are marked) is open. The framework is built for option A (`test.fail()` with the separate count). Changing to option B later means removing the marks, 1 line per known-defect test.

## 10. Risks of the project and responses

The risks to the testing itself (environment, data, AI errors) are TR-01 to TR-10 in strategy section 10. This plan adds the risks to the schedule and the deliverables.

| ID | Risk | Likelihood | Effect | Response |
| ----- | ----- | ----- | ----- | ----- |
| PR-01 | The deadline is not known to the AI, so the 5 days may not fit | Not known | Tasks at the end are cut | Order of work: P1 risks first; the minimum of the brief (40 UI, 30 API tests) is reached before the P2 tests of section 5 are written |
| PR-02 | My confirmations are behind: 107 review findings, 34 possible defects and S-1 wait for me (E7, E8) | Seen | The recorded execution (B8) cannot start | One list of everything that waits for me, kept in the usage log; development runs do not wait |
| PR-03 | No GitHub repository exists yet | Seen | B7 (CI), B9 (issues) and the "green on the last commit" check cannot be done | The workflow file is written and checked for syntax locally; issues are drafted as files in `docs/defects/` and created when the repository exists |
| PR-04 | 302 test executions take longer than the 15 minutes of X10, or load the shared demo | Not measured | A run crosses the hourly reset, or other users are disturbed | Measure after B6; then reduce the engines for the P2 UI tests, or split the run by project; at most 2 full runs per hour |
| PR-05 | The buggy version is reset, changed or not reachable during B9 | Not known | Fewer than 5 defects | Sessions early on day 4; every defect is saved with a trace or screenshot at once |
| PR-06 | One person: nobody else reads the work | Certain | Mistakes of the author and of the AI stay | The AI reviewer in a fresh context; the "Shown to fail" proof; the checks by script |
| PR-07 | The commits carry the Git identity of the machine, not my name | Seen | The repository history does not show me as the author | I set `user.name` and `user.email` before the next commit, or state it in the README |
| PR-08 | The AI loses its context between sessions | Certain | Rules or facts are forgotten or invented | `CLAUDE.md`, the saved prompts, the logs and the evidence files carry the state |

## 11. Deliverables

| Task | Deliverable | State |
| ----- | ----- | ----- |
| B1 | `docs/08-test-plan.md` | This file |
| B2 | `docs/09-acceptance/*.feature` | Planned |
| B3 | `docs/10-test-cases.csv` | Planned |
| B4 | Round TC-R1 in `docs/00-ai-review-log.md` | Planned |
| B5 | `playwright.config.js`, `src/pages/`, `src/api/`, `src/fixtures/`, `tests/ui/auth.setup.js` | Planned |
| B6 | `tests/api/`, `tests/ui/` | Planned |
| B7 | `.github/workflows/tests.yml` | Planned |
| B8 | `docs/11-execution-report.md`; `docs/evidence/tools/known-defects-report.js` | Planned |
| B9 | GitHub Issues `BUG-nn`; `docs/12-defect-summary.md` | Planned |
| B10 | `docs/13-traceability.md`; `docs/evidence/tools/trace-check.js` | Planned |
| B11 | `docs/14-test-summary.md`; `README.md`; a video of 5 minutes | Planned |
| Every task | A row in `docs/00-ai-usage-log.md`; the prompt in `docs/prompts/`; 1 commit | Ongoing |

## 12. Reporting

| Report | When | Content |
| ----- | ----- | ----- |
| Playwright HTML and JSON report | Every run | Result per test and project; trace, screenshot and video of a failure |
| Known-defect count | Every recorded run | Tests "failed, known defect" with their D-numbers, from the JSON report |
| Execution report | After the 3 recorded runs | Result per SRS ID; flaky tests; run time; data left in the demo |
| Defect summary | After B9 | Defects with severity, SRS ID and issue link |
| Test summary | End | Coverage, results, open defects, risks, go or no-go |

## 13. Open points

| # | Point | Closed in |
| - | ----- | ----- |
| 1 | The deadline, and with it the calendar dates of section 7 | By me |
| 2 | Decision S-1 and my confirmations (E7, E8) | Before task B8 |
| 3 | The GitHub repository | Before tasks B7 and B9 |
| 4 | Run time of the full suite against X10 | Task B8 |
| 5 | Whether the 3 engines start on the CI runner | Task B7 |
| 6 | The number of accessibility violations is not known, so the result of the 10 accessibility tests is open | Task B6 |
