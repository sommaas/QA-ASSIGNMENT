# Toolshop — QA strategy v1.0

| Item | Value |
| ----- | ----- |
| Version | 1.0 — the AI's first draft, before review round STRATEGY-R1 |
| Date | 2026-12-26 |
| Based on | `docs/01-srs.md` v1.2, `docs/evidence/a7-verification.md`, `docs/05-adr/0001-framework.md`, `docs/05-adr/0002-test-data-and-auth.md` |
| Status | Draft. Not yet reviewed, not yet confirmed by me |

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First draft by the AI | Task A10, `docs/prompts/10-qa-strategy.md` |

## 1. Purpose

This strategy says what is tested, how deeply, with what, and when testing may start and stop. The test plan (task B1) turns it into a schedule and a list of tests.

## 2. Scope

| In scope | SRS IDs |
| ----- | ----- |
| The normal version of the web UI: registration, login, catalog, product details, cart, checkout, my account, contact, admin pages | FR-AUTH, FR-CAT, FR-PROD, FR-CART, FR-CHK, FR-ACC, FR-CON, FR-ADM |
| The REST API of the normal version | API-01 to API-22 |
| Security of sessions and access control, accessibility of 5 key pages, three browser engines, reliability of the main journey | NFR-03 to NFR-10, NFR-12, NFR-13 |
| The buggy version, for defect hunting only | Task B9 |

| Out of scope | Reason |
| ----- | ----- |
| Load, stress and endurance tests | The environment is a shared public demo (SRS 2.3). NFR-01 is measured with 30 requests sent one after another |
| Google sign-in, two-factor login | Out of scope in SRS 1.2 |
| Anything that needs an email inbox | No inbox is available (SRS 2.3) |
| Forgot password for a real account | It replaces the account's password (D15); it is run only for an unknown email or a throwaway account |
| Changes to seeded records, to the demo accounts or to other people's records | The brief and SRS 2.3 forbid it |
| Penetration testing beyond the access-control requests named in NFR-06 and API-22 | Not authorised on a shared demo |
| Mobile viewports and real Safari | NFR-10 names three desktop engines at 1366 × 900 pixels |

## 3. Product risks

### 3.1 Scales

| Score | Impact: what a failure costs | Likelihood: how sure a failure is |
| ----- | ----- | ----- |
| 5 | A customer cannot finish the main journey, or an order, money or personal data is wrong or open to another person | Seen in the normal version in task A7 |
| 4 | A security control is absent with no loss shown yet, or a main-journey step fails for part of the users | A defect of the same kind was seen in a neighbouring function |
| 3 | A function gives a wrong result and a workaround exists | Many inputs, rules or steps; no defect seen |
| 2 | A wrong message, or a convenience function fails | Few rules; checked once in A7 with no defect |
| 1 | No effect a user would notice | Static content |

**Risk score** = impact × likelihood. **P1**: 15 to 25. **P2**: 8 to 14. **P3**: 1 to 7.

A requirement is tested at the higher of its own SRS priority and the priority of the risk it sits under.

### 3.2 Risk table

| ID | Risk (what can go wrong in Toolshop) | SRS IDs | Evidence | Impact | Likelihood | Score | Priority |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| R-01 | A customer acts on another customer's data: changes the status of their order, downloads their invoice PDF, reads their favourite, changes the status of or replies to their message | NFR-06, API-14, API-15, API-16, API-17, API-22, FR-ACC-07 | D40, D41, D42, D43 | 5 | 5 | 25 | P1 |
| R-02 | Catalog records are created or changed with no token, and an admin function is reached without the admin role | API-22, API-04, API-05, API-20, FR-ADM-01, FR-AUTH-14 | D44, D20 | 5 | 5 | 25 | P1 |
| R-03 | Forgot password replaces the password of any registered email with a value the spec publishes, and the answer tells which emails are registered | FR-AUTH-13, NFR-07 | D15, D5 | 5 | 5 | 25 | P1 |
| R-04 | Orders are wrong: the same cart is ordered twice, a refused order leaves an invoice behind, an empty cart is ordered with total 0 | FR-CHK-09, FR-CHK-11, API-13, NFR-12 | D35, D36, D37 | 5 | 5 | 25 | P1 |
| R-05 | The billing address is accepted or refused against the rules: only the city and state of the postcode lookup pass, and an order without postal code or state is accepted | FR-CHK-03, FR-CHK-04, API-13 | D33, D34 | 4 | 5 | 20 | P1 |
| R-06 | The payment step lets invalid payment data through: unknown method, 0, 1, 7 or 13 installments, an enabled button with empty card fields, a method changed after the check | FR-CHK-05, FR-CHK-06, FR-CHK-07, FR-CHK-08, API-19 | D4, D38, D39 | 4 | 5 | 20 | P1 |
| R-07 | The session ends after 300 seconds inside checkout: "Confirm" fails with 401 and the page shows no error. A token stays valid after a password change | FR-AUTH-17, FR-AUTH-12, API-06, API-07, NFR-05, FR-ACC-05 | D50, D26, D24 | 4 | 5 | 20 | P1 |
| R-08 | An error answer shows internals or is a server error: a raw database error with host and schema names, 500 on refresh without a token, 500 on a card order with empty details | NFR-12, API-18, NFR-04, FR-ACC-03 | D25, D24, D36, D17 | 4 | 5 | 20 | P1 |
| R-09 | The UI is served over plain HTTP with no redirect | NFR-03 | D47 | 4 | 5 | 20 | P1 |
| R-10 | The main journey (register, log in, find a product, cart, checkout, invoice) or one of its guard cases breaks in one of the three engines | FR-AUTH-01, FR-AUTH-08, FR-AUTH-09, FR-CAT-01, FR-CAT-02, FR-PROD-01, FR-CART-01, FR-CART-03, FR-CART-04, FR-CART-06, FR-CHK-01, FR-CHK-02, FR-CHK-10, FR-ACC-07, API-01, API-02, API-08, API-10, API-11, NFR-10, NFR-13 | Many steps over 6 screens; the journey was completed in A7 on Chromium only (V42); Firefox and WebKit only loaded the home page (`a8-engines-output.txt`) | 5 | 3 | 15 | P1 |
| R-11 | Registration accepts or refuses the wrong people: exactly 18 years is refused, 76 to 90 years is accepted, no date of birth skips the age rule, the UI message says 6 characters where the rule is 8 | FR-AUTH-02, FR-AUTH-03, FR-AUTH-04, FR-AUTH-05, FR-AUTH-06, FR-AUTH-07, API-03 | D1, D2, D21, D22, D23 | 3 | 5 | 15 | P1 |
| R-12 | The cart holds what the rules forbid: an out-of-stock product through the API, 100 items by adding 99 and 1 | FR-PROD-04, FR-PROD-02, FR-CART-02, FR-CART-05, API-12 | D30, D31, D32 | 3 | 5 | 15 | P1 |
| R-13 | Search, filter and sort show an incomplete or unfiltered list: "hammer" does not find "Sledgehammer", a parent category alone gives 0 products through the API, an invalid sort is ignored without an error | FR-CAT-03, FR-CAT-04 to FR-CAT-10, FR-CAT-12, API-09 | D18, D27, D28 | 3 | 5 | 15 | P1 |
| R-14 | The password change form gives the wrong message for empty fields, or accepts a change without the current password | FR-ACC-04, FR-ACC-05 | D14 | 4 | 5 | 20 | P1 |
| R-15 | The contact form loses a message: 251 characters does nothing and says nothing; a guest message without an email is stored | FR-CON-01 to FR-CON-06, API-17 | D3, D45, D46 | 2 | 5 | 10 | P2 |
| R-16 | Three failed logins lock an account with no way for the customer to unlock it; a disabled account logs in | FR-AUTH-10, FR-AUTH-11, FR-AUTH-16, FR-AUTH-15 | V08, V09: the rule works as specified | 3 | 3 | 9 | P2 |
| R-17 | A key page has a critical or serious accessibility violation, or a form field has no label | NFR-08, NFR-09 | Not measured yet | 3 | 3 | 9 | P2 |
| R-18 | An admin function (brands, products, categories, users, order status, messages, reports) saves wrong data or fails | FR-ADM-02 to FR-ADM-10 | V59, V60: brand add, edit, delete and order status worked | 3 | 3 | 9 | P2 |
| R-19 | Profile, favourites and invoice details show or save wrong data | FR-ACC-01, FR-ACC-02, FR-ACC-03, FR-ACC-06, FR-ACC-08, FR-PROD-05, FR-PROD-06, FR-CART-07, FR-CAT-14 | V48: update worked | 3 | 3 | 9 | P2 |
| R-20 | The invoice PDF is not ready when the customer asks; the order status changes by itself | FR-ACC-09, FR-ADM-05 | D48 | 2 | 3 | 6 | P3 |
| R-21 | Catalog reads or the home page exceed the time limits | NFR-01, NFR-02 | V63: 95th percentile 701 ms against a 2 000 ms limit | 3 | 2 | 6 | P3 |
| R-22 | Convenience functions fail: related products, compare, CO₂ sort, eco filter, rentals, 7 languages, unknown address, empty cart page, feedback messages, guest checkout through the API | FR-PROD-03, FR-PROD-07, FR-CAT-11, FR-CAT-13, FR-CAT-15, FR-CAT-16, FR-CART-08, FR-AUTH-18, FR-ACC-10, NFR-11, NFR-14, NFR-15, API-21 | D8, D9, D29 | 2 | 3 | 6 | P3 |

### 3.3 What each priority gets

| Risk priority | Test design | Automation | Engines | Run |
| ----- | ----- | ----- | ----- | ----- |
| P1 | Every requirement under the risk: 1 positive case, the negative cases of its criteria, and the boundary values of every limit | Every case automated; API level where the rule is in the API, UI level where the rule is a screen rule | UI tests on Chromium, Firefox and WebKit | Every push |
| P2 | Every requirement: 1 positive case and 1 negative or boundary case | Automated at API level; at UI level when the test needs fewer than 10 steps | Chromium | Every push |
| P3 | 1 case per requirement | Not automated, unless an existing page object makes it a test of fewer than 10 lines | Chromium, by hand, once | Once before the test summary |

## 4. Test mix

| Level or type | What it checks | Planned amount | Tool | Risks |
| ----- | ----- | ----- | ----- | ----- |
| API tests | Status, body, validation, access control with 4 callers (no token, owner, other customer, admin) | At least 32 tests (about 42 percent of the automated tests) | Playwright Test, `request` | R-01 to R-08, R-11, R-12, R-13, R-15 |
| UI functional tests | Screen rules, messages, navigation, state after an action | At least 40 tests (about 53 percent) | Playwright Test, page objects | R-05, R-06, R-07, R-10 to R-16, R-18, R-19 |
| End-to-end journey | Register through the API, log in, search, add to cart, check out, find the invoice | 1 test, on 3 engines | Playwright Test | R-10 |
| Data-isolation tests | Customer B asks for customer A's invoice, PDF, favourite, message, user record; each with a positive control (A gets 200) | At least 5 tests, counted in the API tests | Playwright Test, 2 throwaway users | R-01 |
| Accessibility smoke | axe rules for WCAG 2.1 A and AA on Home, Login, Register, Product details, Cart: 0 critical or serious violations | 1 test with 5 pages | `@axe-core/playwright` | R-17 |
| Cross-browser | The tests tagged `@P1` | All P1 UI tests on 3 engines | Playwright projects | R-10 |
| Exploratory sessions on the buggy version | Compare the buggy version with the normal one, area by area | 4 sessions of 45 minutes, 1 charter each | Browser, DevTools, the automated suite pointed at the buggy URLs | All; task B9 |
| Reviews (static testing) | SRS, design, strategy and test cases reviewed by an AI reviewer in a fresh context; I decide each finding | 4 rounds, at least 40 findings | `qa-reviewer` agent | All |
| Performance check | 30 sequential `GET /products` requests, 95th percentile | 1 measurement per run report | Playwright Test | R-21 |

Why more API tests than a UI-heavy mix would have: 9 of the 14 P1 risks (R-01 to R-06, R-08, R-11, R-12) are rules of the API (access control, validation, order integrity). A UI test cannot send the request of "another customer", and the UI hides several of these defects (the UI clamps a quantity that the API stores).

### 4.1 Test design techniques

| Technique | Where it is applied | Values |
| ----- | ----- | ----- |
| Boundary value analysis | Quantity; age; password length; message length; name lengths; token age | 0, 1, 99, 100 items; 18 years minus 1 day, 18 years, 75 years, 76 years; 7, 8 characters; 49, 50, 250, 251 characters; 40, 41 characters; 290, 310 seconds |
| Equivalence partitioning | Email formats; payment methods; search terms; callers | Valid, malformed, duplicate email; 5 listed methods and 1 unknown; term in a name, term in no name, empty; guest, owner, other customer, admin |
| Decision table | Access control (caller × resource × action); payment (method × details valid × installments); checkout step 2 (signed in × cart filled) | 1 rule per column, every combination of the conditions listed |
| State transition | Login lock counter (0, 1, 2, 3 locked, unlocked); token (issued, refreshed, expired, logged out); cart (none, filled, emptied, ordered); order status | Every valid transition once, and 1 invalid transition per state |

## 5. Tests for behaviour that is already known to be wrong

Task A7 found 34 possible defects in the normal version. The rule for them:

| Rule | Detail |
| ----- | ----- |
| The assertion states what the SRS requires | Never the wrong behaviour that was seen |
| The test is marked as a known failure with its D-number | Tag `@known-defect`, annotation with the D-number, `test.fail()` so that the run stays readable |
| It is reported as failed | The execution report counts it under "failed, known defect", with the D-number. It is never counted as passed |
| It tells when the app changes | With `test.fail()`, a test that starts to pass turns the run red, so a fix is noticed |
| A possible defect is a defect only after I confirm it | Until then the report says "possible defect" |

**Open decision S-1** (mine to take): whether known failures are marked with `test.fail()` as above, or left as plain red tests. The draft recommends `test.fail()` plus a separate count, because a suite that is always red hides new failures.

## 6. Proof that the tests can fail

| Measure | Target |
| ----- | ----- |
| Each new test is run once with a wrong expected value and must fail | 100 percent of the automated tests; noted in the pull request or commit of the test |
| The suite is run against the buggy version | At least 5 tests fail there that pass on the normal version; each failure is traced to a defect report or explained |
| No answer of the API is replaced by a canned one in a test that counts for a requirement | 0 such tests (ADR 0002, decision 3) |

## 7. Environment, data and tools

| Topic | Decision | Source |
| ----- | ----- | ----- |
| Tool | Playwright Test with JavaScript, `@axe-core/playwright` | ADR 0001 |
| Accounts | Own customer account for positive flows; throwaway users for anything that can damage an account; demo admin only on records the run created | ADR 0002, decision 1 |
| Session | One form login in the setup project; each worker renews through the API before a login is 200 seconds old | ADR 0002, decision 2 |
| Test data | Made through the API, removed in teardown, unique names, no fixed seeded IDs or counts | ADR 0002, decision 3 |
| Configuration | URLs and credentials from `.env`; secrets in CI secrets | CLAUDE.md, rule 3 |
| CI | GitHub Actions, HTML report as an artifact | Task B7 |

## 8. Entry, suspension and exit criteria

### 8.1 Entry: test execution may start when

| # | Criterion | How it is measured |
| - | ----- | ----- |
| E1 | SRS v1.2 has 0 `<TBD>` markers, and every `[verify]` left in a P1 requirement is listed as an open question | Text search of `docs/01-srs.md` |
| E2 | 100 percent of the P1 requirements have at least 1 test case in `docs/10-test-cases.csv` | Traceability script |
| E3 | The UI home page and `GET /products` answer 200 | Setup project |
| E4 | The project account logs in through the form and `/account` is shown | Setup project |
| E5 | All 10 variables of `.env.example` are set | Setup project stops and names the missing variable |
| E6 | The 3 smoke tests pass on Chromium | `npm run test:smoke` |

### 8.2 Suspension: a run is stopped and repeated when

| # | Criterion |
| - | ----- |
| S1 | More than 20 percent of the requests in the setup project answer with 5xx or with a Cloudflare challenge page |
| S2 | The admin record's `created_at` differs between the start and the end of the run (the database was reset) |
| S3 | The project account answers 423 (locked) or 403 (disabled) |

### 8.3 Exit: testing is finished when

| # | Criterion | Target |
| - | ----- | ----- |
| X1 | P1 requirements with at least 1 executed automated test | 100 percent (42 of 42) |
| X2 | P2 requirements with at least 1 executed test, automated or manual | At least 90 percent |
| X3 | P1 tests that pass, or fail with a linked defect ID | 100 percent; 0 failures without a defect ID |
| X4 | P1 UI tests on Chromium, Firefox and WebKit | Same result on all 3 engines, or a defect logged for the difference |
| X5 | Flaky tests over 3 full runs with no code change in between | At most 2 percent of the tests change result; each one is analysed in the execution report |
| X6 | Accessibility | 0 critical or serious axe violations on the 5 pages, or 1 defect logged per violated rule |
| X7 | Defects from the buggy version | At least 5 reported, each with steps, expected and actual result, evidence, severity and SRS ID |
| X8 | Full run time on CI | At most 15 minutes |
| X9 | Secrets in the repository | 0 hits of a search for the values of `.env` and for token-shaped strings over the whole Git history |
| X10 | Open defects of severity "critical" with no report | 0 |

## 9. Defects

| Topic | Rule |
| ----- | ----- |
| Where | GitHub Issues, ID `BUG-nn`; summary in `docs/12-defect-summary.md` |
| Fields | Title, environment (normal or buggy), steps, expected result with SRS ID, actual result, evidence, severity, priority |
| Severity | Critical: data of another person reachable or changed, or an order is wrong. Major: a P1 requirement fails with no workaround. Minor: a P2 or P3 requirement fails, or a workaround exists. Trivial: text or layout |
| Normal version | The 34 possible defects of task A7 stay "possible" in the SRS until I confirm each; the confirmed ones are reported like any other defect |
| Buggy version | Defects are searched area by area by comparing with the normal version; a difference is a defect only when a requirement says which side is right |

## 10. Risks to the testing itself

| # | Risk | Response | Source |
| - | ----- | ----- | ----- |
| P1 | The shared database is reset during a run | Setup re-registers the account; suspension criterion S2 | ADR 0002 C8 |
| P2 | Other users change the data | Expected values are computed from the API at run time | ADR 0002 C9 |
| P3 | A token expires inside a test | Test timeout 60 seconds; login renewed at 200 seconds | ADR 0002, decision 2 |
| P4 | A test locks or damages the project account | Throwaway users for every negative login and password test | ADR 0002, decision 1 |
| P5 | Orders and messages cannot be deleted | At most 15 orders and 5 messages per run | ADR 0002 C12 |
| P6 | Cloudflare blocks the CI runner | At most 4 workers; suspension criterion S1; `[verify]` in task B7 | `docs/02-architecture.md` T6 |
| P7 | The AI writes a test that passes for the wrong reason | Section 6; I read every test before it is committed | Brief, rule 1 |
| P8 | The AI invents a selector, a message or an endpoint | CLAUDE.md section 4; every expected text is quoted from the SRS | CLAUDE.md |

## 11. Measures reported at the end

| Measure | Formula |
| ----- | ----- |
| Requirement coverage per priority | Requirements with at least 1 executed test ÷ requirements of that priority |
| Pass rate | Passed ÷ executed, with known-defect failures shown separately |
| Flaky rate | Tests whose result changed over 3 runs ÷ tests |
| Defects | Count by severity and by area, normal and buggy version separately |
| AI review yield | Findings accepted, changed and rejected per round |

## 12. Open points

| # | Point | Closed in |
| - | ----- | ----- |
| 1 | Decision S-1: how known failures are marked | Before task B5 |
| 2 | Whether Cloudflare challenges the CI runner | Task B7 |
| 3 | The limits of NFR-01 and NFR-02 are assumptions with no stakeholder behind them | Stays open; stated in the test summary |
