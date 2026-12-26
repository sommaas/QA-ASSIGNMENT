# Toolshop QA Project

An AI-driven QA project for the Toolshop demo app (Practice Software Testing, by Testsmith). Individual work, written in JavaScript with Playwright Test.

| Application under test | UI | API |
| ----- | ----- | ----- |
| Normal version (all tests run here) | https://practicesoftwaretesting.com | https://api.practicesoftwaretesting.com |
| Buggy version (defect hunting only, task B9) | https://with-bugs.practicesoftwaretesting.com | https://api-with-bugs.practicesoftwaretesting.com |

Author: Soma Das

Demo video (5 minutes): link to be added.

## What is in this repository

| Path | Content |
| ----- | ----- |
| `CLAUDE.md` | The rules the AI follows in every session |
| `.claude/` | The reviewer agent (`agents/qa-reviewer.md`) and 5 reusable skills (`skills/`) |
| `docs/00-ai-usage-log.md` | One row per task: tool and model, prompt file, what the AI produced, what was changed |
| `docs/00-ai-review-log.md` | Every review round: finding, severity, decision, reason |
| `docs/01-srs.md` | Software requirements specification (tasks A2, A3, A7) |
| `docs/02-architecture.md` | System architecture, endpoint table, auth flow (A4) |
| `docs/03-data-model.md` | Data flow diagrams and ER model (A5) |
| `docs/04-interfaces.md` | Interfaces and contract tests (A6) |
| `docs/05-adr/` | Architecture decision records: framework; test data and auth (A8) |
| `docs/06-compliance-review.md` | Compliance review of the design against the SRS (A9) |
| `docs/07-qa-strategy.md` | QA strategy (A10) |
| `docs/08-test-plan.md` | Test plan (B1) |
| `docs/09-acceptance/` | Acceptance scenarios, Given/When/Then feature files (B2) |
| `docs/10-test-cases.csv` | Test cases (B3, B4) |
| `docs/10-test-design.md` | The test design models behind the test cases (B3) |
| `docs/11-execution-report.md` | Execution report and flaky-test analysis (B8) |
| `docs/12-defect-summary.md` | Defect summary (B9) |
| `docs/13-traceability.md` | Traceability matrix (B10) |
| `docs/14-test-summary.md` | Test summary report, go / no-go, reflection (B11) |
| `docs/prompts/` | The saved prompt of every AI step, numbered in order |
| `docs/reviews/` | Raw reviewer output and the decisions of each review round |
| `docs/evidence/` | OpenAPI spec copy, feature inventory, screenshots, check scripts and their output |
| `src/pages/` | Page objects |
| `src/api/` | API client |
| `src/fixtures/` | Configuration from `.env`, fixtures, test data builders |
| `tests/ui/` | UI tests and the auth setup |
| `tests/api/` | API tests |
| `playwright.config.js` | Playwright configuration |
| `.github/workflows/tests.yml` | CI workflow |

## How to run the tests

Prerequisite: Node 22.12 or newer (`@axe-core/playwright` 4.14.1 needs it; the project was built with Node 24.16.0).

1. `npm install`
2. `npx playwright install`
3. Copy `.env.example` to `.env` and fill in:
   - your own registered customer account: `USER_EMAIL`, `USER_PASSWORD`, `USER_FIRST_NAME`, `USER_LAST_NAME`
   - the admin account: `ADMIN_EMAIL`, `ADMIN_PASSWORD`

The 4 URLs are already in `.env.example`. The file `.env` is never committed.

| Command | What it runs |
| ----- | ----- |
| `npm test` | All tests |
| `npm run test:api` | API tests only |
| `npm run test:ui` | UI tests on Chromium |
| `npm run test:p1` | Tests tagged `@P1` |
| `npm run test:smoke` | Tests tagged `@smoke` |
| `npm run report` | Opens the HTML report of the last run |

One test by its ID:

```
npx playwright test -g "TC-AUTH-001"
```

The suite is written for the normal version. The buggy version is an older build (other routes, numeric IDs, no cart API), so the suite cannot run against it unchanged; its 16 defects were found by exploration and are in `docs/12-defect-summary.md` and `docs/defects/`.

## How the tests are built

- 6 Playwright projects: `account`, `setup`, `api`, `chromium`, `firefox`, `webkit`. Firefox and WebKit run the `@P1` UI tests only.
- The `account` project makes sure through the API that the project account exists (the demo is reset every hour). Login once: the `setup` project logs in through the form and saves the browser state. UI tests reuse it.
- Each test creates the data it needs through the API, with a unique name (time plus random), and removes it afterwards.
- Tests are independent. No test depends on another test or on run order.
- Locators use the `data-test` attribute first, then role and accessible name, then label.
- No hard waits. Tests use web-first assertions or wait for a specific response.
- Assertions live in the tests. Page objects expose locators and actions only.
- Test titles carry the IDs and tags, for example `TC-AUTH-001 FR-AUTH-01 login with valid credentials @P1 @smoke`. Known defects of the normal version are tagged `@known-defect` and are expected to fail.

## CI

- The workflow `.github/workflows/tests.yml` runs on every push (Node 24, 2 workers, 1 retry) and uploads the HTML report and the JSON results as artifacts.
- It runs the **API tests** (project `api`, 49 tests, plus the `account` setup). It does not run the UI tests: on a GitHub-hosted runner the UI answers every page with the Cloudflare page "Performing security verification", so no page of the app loads there. The API is not affected.
- The UI tests (40 tests on Chromium, the `@P1` tests also on Firefox and WebKit) run on a local machine with `npm test`; the 3 recorded full runs are in `docs/11-execution-report.md`.
- The workflow needs these GitHub Secrets: `USER_EMAIL`, `USER_PASSWORD`, `USER_FIRST_NAME`, `USER_LAST_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

## How AI was used

- Tool and model: Claude Code (VS Code extension), model `claude-fable-5-2`.
- The AI drafts, the human decides.
- Every AI step has a saved prompt in `docs/prompts/` and a row in `docs/00-ai-usage-log.md`.
- Reviews are done by a separate reviewer agent in a fresh context. Findings and decisions are in `docs/00-ai-review-log.md`: 5 rounds, 155 findings, 113 accepted, 41 changed, 1 rejected.
- Nothing is invented (`CLAUDE.md`, section 4): only the OpenAPI spec, the feature inventory and the live app are sources. Anything else is tagged `[verify]`.

## Results

State of 2026-12-26. Details: `docs/14-test-summary.md`.

| Item | Value |
| ----- | ----- |
| Requirements | 123 (42 P1, 50 P2, 16 P3, 15 non-functional) |
| Acceptance scenarios | 218 |
| Test cases | 358, each with a requirement ID and a named test design technique |
| Automated tests | 89 (49 API, 40 UI); 163 executions per full run on 6 projects (162 on 5 projects in the 3 recorded runs) |
| P1 requirements with an executed automated test | 42 of 42 (100 percent) |
| Requirements with an executed automated test | 57 of 123 |
| Full runs | 3 local runs. Runs 2 and 3: 0 unexpected failures. Run 1: 7 unexpected failures on WebKit while the demo did not answer for about 2 minutes (`docs/11-execution-report.md`, section 3) |
| Known defects of the normal version in the suite | 7 tests fail as predicted on 6 possible defects (D2, D18, D40, D44, D52, D53) |
| Possible defects of the normal version | 36 (`docs/01-srs.md`, section 7.1) |
| Defects reported for the buggy version | 16: 3 critical, 10 major, 3 minor (`docs/12-defect-summary.md`) |
| Go / no-go | Normal version: no-go, draft (`docs/14-test-summary.md`, section 7) |

## Notes on the shared demo

- The demo database is reset shortly after every full hour, and for some minutes after it the API can answer 500 or not at all. Start a full run after minute 12 of the hour; the CI workflow waits by itself. Data may disappear between two runs.
- The tests only touch data they created. They never change the shared demo accounts.
- Orders and contact messages cannot be deleted, so the test plan limits how many the runs create per hour (`docs/08-test-plan.md`, section 6.1).
- Never run the forgot-password flow on a real account: it replaces the password of that account with a publicly known value (`docs/01-srs.md`, FR-AUTH-13).
