# ADR 0001 — Test automation framework

| Item | Value |
| ----- | ----- |
| Version | 1.2 |
| Date | 2026-12-26 |
| Status | Proposed. Drafted by the AI; it becomes "Accepted" on the day I confirm it. Open point 2 (the statements about Cypress and Selenium) must be read first |
| Decides | Which tool runs the UI tests, the API tests and the accessibility checks |
| SRS IDs that drive it | NFR-10 (three browser engines), NFR-08 and NFR-09 (axe checks), API-01 to API-22 (API tests), API-09 (`QUERY` method), FR-AUTH-17 and API-06 (300-second token), NFR-01 and NFR-02 (timing checks without parallel load) |

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First version | Task A8, `docs/prompts/08-adr.md` |
| 1.1 | 2026-12-26 | Status "Proposed"; two context facts that had no source are marked as a plan; the engine check counts the 9 product cards and its script is saved; trace kept on failure; rules for the timing checks and for the token-lifetime tests | Review round DESIGN-R1, findings 31, 38 to 42 (`docs/00-ai-review-log.md`) |
| 1.2 | 2026-12-26 | `json` reporter added; no trace and no video on CI, no screenshot for the tests that type a password and for the admin UI tests; tag `@chromium-only` kept out of `firefox` and `webkit`; no retry for tests tagged `@known-defect`; the target version is chosen by `TARGET` | Review round PLAN-R1, findings 11, 21, 24, 25, 30 |

## 1. Context

| Fact | Source |
| ----- | ----- |
| The app is an Angular single-page app; its elements carry `data-test` attributes | `docs/evidence/feature-inventory.md` |
| The back end is a JSON REST API with a bearer token that lives 300 seconds | SRS API-01, API-06; A7 V12 |
| The UI loads the product list with the HTTP method `QUERY` and a JSON body | SRS D11; A7 V67 |
| The session token is in `localStorage`, the cart ID in `sessionStorage` | `docs/04-interfaces.md` IF-21; A7 V66 |
| P1 UI tests must pass on Chromium, Firefox and WebKit | Brief task B6; SRS NFR-10 |
| 40 UI tests and 30 API tests are needed, with test data made and removed through the API | Brief tasks B5, B6 |
| An accessibility smoke test with axe is needed | Brief task B6; SRS NFR-08 |
| CI runs on GitHub Actions and publishes an HTML report | Brief task B7 |
| One person, one language (JavaScript) | My decisions for this project (individual submission; `CLAUDE.md` section 2 for the language). The brief leaves the deadline to the instructor |
| The development machine is Windows 11. CI is GitHub Actions (`CLAUDE.md` section 2); a Linux runner is the plan for task B7, not yet a fact | Task A1; plan |

## 2. Options

| # | Option | What would be used |
| - | ----- | ----- |
| A | Playwright Test | `@playwright/test` for UI and API, `@axe-core/playwright` |
| B | Cypress | `cypress` for UI and API (`cy.request`), a community axe plug-in |
| C | Selenium WebDriver | `selenium-webdriver` with Mocha as runner, an HTTP library for the API tests, `@axe-core/webdriverjs` |

## 3. Comparison

"Checked" means tried in this project. Statements about options B and C come from their documentation as I know it and were not tried here; they are marked `[doc]`.

| Criterion | Why it matters here | A Playwright Test | B Cypress | C Selenium WebDriver |
| ----- | ----- | ----- | ----- | ----- |
| Chromium, Firefox and WebKit on Windows and on Linux CI | NFR-10, task B6 | All three engines install with one command; checked: each one loaded the home page and showed the 9 product cards, counted by `data-test`, on this Windows machine (`docs/evidence/design-checks-output.txt` E1, script `docs/evidence/tools/design-checks.js`; the earlier `a8-engines-output.txt` counted all 27 elements whose `data-test` starts with "product-"). Linux CI is not checked until task B7 `[verify]` | Chromium family and Firefox; WebKit support is marked experimental `[doc]` | Drives real browsers; Safari only on macOS, so no WebKit engine on a Windows machine or a Linux runner `[doc]` |
| API tests in the same runner | 30 API tests, data setup through the API | Built-in request client; checked in A7 (run 3) | `cy.request` `[doc]` | Not included; a second library is needed |
| HTTP method `QUERY` | API-09: the UI's own list call | Checked: `request.fetch(url, { method: 'QUERY', data })` → 200 (A7 V67) | Not checked `[verify]` | Depends on the HTTP library chosen `[verify]` |
| Start a test already signed in | Token in `localStorage`, 300-second lifetime | Storage state and init scripts; checked: token and cart ID placed in storage (A7 V66) | `cy.session` and `localStorage` commands `[doc]` | Possible by running script in the page after a first navigation `[doc]` |
| Waiting | CLAUDE.md forbids fixed waits | Assertions wait and retry by themselves | Commands wait and retry by themselves `[doc]` | Explicit waits must be written for each step `[doc]` |
| Parallel runs on one machine | 70 tests against a shared demo that answered single calls in 520 to 2 240 ms | Worker processes built in | Parallel runs need several machines or a paid service `[doc]` | Depends on the runner chosen |
| Report and failure evidence | Tasks B7, B8 | HTML report, trace, screenshot and video built in | Screenshots and video built in; HTML report by plug-in `[doc]` | By extra reporter packages |
| Accessibility checks | NFR-08, NFR-09 | `@axe-core/playwright`, maintained by the makers of axe | Community plug-in `[doc]` | `@axe-core/webdriverjs`, maintained by the makers of axe `[doc]` |
| Parts to install and keep working | One person | 1 package and 1 axe package | 1 package and 1 plug-in | Runner, assertion library, HTTP library, drivers, reporter, axe package |
| Already used in this project | Scripts of tasks A2 and A7 | Yes: the exploration and verification scripts in `docs/evidence/tools/` | No | No |

## 4. Decision

**Option A: Playwright Test with JavaScript (CommonJS), plus `@axe-core/playwright`.**

Reasons, in order of weight:

1. It is the only option of the three where all required engines ran on the Windows machine (checked) and are supported on a Linux CI runner without an experimental switch or a Mac (NFR-10; the CI part is confirmed in task B7).
2. UI tests, API tests and data setup share one runner, one configuration and one report. The `QUERY` method, which the app itself uses, was shown to work (V67).
3. The two storage seams that the test design depends on (token and cart ID) were shown to work with it (V66).
4. It is already installed and used; no second tool has to be learned by the one person who does this project.

## 5. Consequences

| # | Consequence | What is done about it |
| - | ----- | ----- |
| 1 | Playwright's WebKit is the engine, not the Safari product; a Safari-only problem can be missed | Stated as a limit in the test plan; NFR-10 names engines, not products |
| 2 | UI and API tests depend on one tool; a breaking change in it stops both | The version is pinned in `package-lock.json`; CI installs with `npm ci` |
| 3 | The built-in retry can hide a flaky test | Retries are 0 on the development machine and 1 on CI; a test that passes only on retry is listed as flaky in the execution report (task B8) |
| 4 | Parallel workers load a shared demo that other people use | At most 4 workers; no load or stress test (SRS 2.3) |
| 5 | A test that takes longer than the token lives fails for a reason that is not a defect | Test timeout 60 seconds; see ADR 0002 for how tokens are handled. The few tests whose subject is the token lifetime are a group of their own (section 6) |
| 6 | Other workers of the same run are parallel load for a timing check | The timing checks run alone (section 6) |

## 6. Configuration that follows from this decision

| Setting | Value | Reason |
| ----- | ----- | ----- |
| `testIdAttribute` | `data-test` | The app's own attribute; first choice of locator (CLAUDE.md section 7) |
| Projects | `setup`, `api`, `chromium`, `firefox`, `webkit`, `slow`, `timing` | `firefox` and `webkit` run the tests tagged `@P1` except those tagged `@chromium-only` (`grepInvert`): the 2 P1 tests that place an order without being the journey; `chromium` runs all UI tests; `slow` and `timing` are described below |
| `baseURL` and API URL | From `.env`: `BASE_URL` and `API_URL`, or `BUGGY_BASE_URL` and `BUGGY_API_URL` when the run is started with `TARGET=buggy` (task B9) | No URL in the code (CLAUDE.md section 2) |
| Viewport | 1366 × 900 pixels | SRS section 2.2 and NFR-10 |
| Test timeout | 60 seconds | Well inside the 300-second token lifetime |
| Assertion timeout | 10 seconds | Single API calls took up to 2 240 ms from this network (`feature-inventory.md`) |
| Retries | 0 locally, 1 on CI; 0 everywhere for tests tagged `@known-defect` | Consequence 3. A known-defect test that leaves an order or a message would leave it twice when it is retried |
| Workers | 4 at most | Consequence 4 |
| Trace, screenshot, video | Locally: trace kept on failure (`retain-on-failure`), screenshot on failure, video kept on failure. On CI: no trace and no video; screenshot on failure, except for the tests that type a password and the admin UI tests, which keep nothing | A trace stores the values a test types and the network traffic with its tokens `[verify in task B5 on the installed version]`, and admin pages show other users' names, emails and addresses; the CI report is uploaded from a public repository (ADR 0002, decision 2, step 8). A CI failure is reproduced locally, where the trace stays on the machine |
| Token-lifetime tests (API-06, NFR-05, FR-AUTH-17) | Tag `@slow`, project `slow`, test timeout 420 seconds, Chromium only for the UI case. They wait by asking `GET /users/me` every 10 seconds until it answers 401 (`expect.poll`): a wait for a condition, not a fixed wait | Their criteria need 310 to 320 real seconds, more than the 60-second timeout of every other test. At most 3 tests; they run beside the other workers |
| Timing checks (NFR-01, NFR-02) | Project `timing`, 1 worker, started after the other projects have finished | NFR-01 is measured with requests sent one after another and no parallel load |
| Reporters | `list`, `html` and `json`; `github` added on CI | Task B7. The known-defect count (task B8) and the traceability matrix (task B10) read the JSON report |

## 7. Open points

| # | Point | Closed in |
| - | ----- | ----- |
| 1 | The three engines on the Linux CI runner `[verify]` | Task B7 |
| 3 | `QUERY` support in Cypress and in a Selenium-side HTTP library `[verify]` | Not planned: neither option was chosen, and the decision does not rest on this row alone |
| 2 | Statements marked `[doc]` about Cypress and Selenium were not tried in this project; they are the reason those options were not chosen, so I must read them against the current documentation of both tools before submission | Before submission |

## 8. Options not chosen

| Option | Why not |
| ----- | ----- |
| B Cypress | WebKit is experimental, so a P1 run on three engines would rest on a switch its makers do not call stable; parallel runs on one machine are not built in; `QUERY` support was not shown |
| C Selenium WebDriver | No WebKit engine on Windows or Linux, so NFR-10 could not be met in CI; six parts to assemble and maintain; waits must be hand-written, which is where fixed waits creep in |
