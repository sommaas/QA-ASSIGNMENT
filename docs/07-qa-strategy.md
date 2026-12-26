# Toolshop — QA strategy v2.1

| Item | Value |
| ----- | ----- |
| Version | 2.1 — v2.0 (after review round STRATEGY-R1) with the changes of review round PLAN-R1 |
| Date | 2026-12-26 |
| Based on | `docs/01-srs.md` v1.4, `docs/evidence/a7-verification.md`, `docs/05-adr/0001-framework.md` v1.1, `docs/05-adr/0002-test-data-and-auth.md` v1.2, `docs/06-compliance-review.md` |
| Status | The decisions on the 33 findings were drafted by the AI and are in `docs/00-ai-review-log.md`. Confirmed by me as drafted on 2026-12-27, except findings 10, 21 and 33 (decision open, see the log). Decision S-1 (section 5) is open |

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First draft by the AI | Task A10, `docs/prompts/10-qa-strategy.md` |
| 2.0 | 2026-12-26 | Review round STRATEGY-R1 applied: 33 findings. Risks reworded as breaches of a requirement and re-scored one event at a time (25 risks, 13 of them P1); one meaning for "P1"; all 15 NFRs in scope with an exit criterion; planned tests per risk; boundary values at the limits; search partitions that reach D18; a rule and a mechanism for known-defect tests; data budget; entry, suspension, resumption and exit criteria that a script or a count can check; a go or no-go rule | Round STRATEGY-R1 (`docs/reviews/STRATEGY-R1-raw.md`, `docs/00-ai-review-log.md`) |
| 2.1 | 2026-12-26 | Planned amounts of section 4 and the "32" of section 5 replaced by a pointer to the test plan, section 5; exploratory sessions: 2 first, 2 more only while fewer than 5 defects are confirmed; email partitions follow FR-AUTH-07; the data budget holds per hour for all runs; E9 depends on the measured run time; E8 names PLAN-R1 and TC-R1 | Review round PLAN-R1, findings 5, 13, 15, 20, 26, 33 |

## 1. Purpose

This strategy says what is tested, how deeply, with what, and when testing may start and stop. The test plan (task B1) turns it into a schedule and a list of tests.

**Two words that must not be mixed up:**

| Word | Meaning | Values |
| ----- | ----- | ----- |
| Priority of a **requirement** | The priority column of the SRS (rule in SRS 3.0). The tag `@P1`, the exit criteria and the cross-browser run always mean this one | P1: 42 requirements (29 FR, 13 API); P2: 50; P3: 16. The 15 NFRs have no priority; section 2.1 gives each its measure |
| Priority of a **risk** | Follows from the risk score (section 3). It decides the order of the work, where known-defect tests are written, and where exploratory time goes. It does not change the priority of a requirement | P1: 13 risks; P2: 10; P3: 2 |

## 2. Scope

### 2.1 In scope

| In scope | SRS IDs |
| ----- | ----- |
| The normal version of the web UI: registration, login, catalog, product details, cart, checkout, my account, contact, admin pages | FR-AUTH, FR-CAT, FR-PROD, FR-CART, FR-CHK, FR-ACC, FR-CON, FR-ADM |
| The REST API of the normal version | API-01 to API-22 |
| The buggy version, for defect hunting only | Task B9 |

All 15 non-functional requirements are in scope. Each is measured as the SRS states it:

| NFR | What is run | Level | Automated |
| ----- | ----- | ----- | ----- |
| NFR-01 | 30 `GET /products` requests one after another, 95th percentile ≤ 2 000 ms | API, project `timing` | Yes |
| NFR-02 | 10 loads of the home page on Chromium, first card visible ≤ 5 seconds in 9 of 10 | UI, project `timing` | Yes |
| NFR-03 | `http://` requests to the UI and the API → 301 or 308; every request of the journey uses `https://` | API and UI | Yes |
| NFR-04 | No `password` key in 4 named answers; `type="password"` on Login, Register, Profile | API and UI | Yes |
| NFR-05 | `expires_in` 300; 200 at 290 seconds, 401 at 310 seconds; 401 after refresh and logout | API, group `@slow` | Yes |
| NFR-06 | Every cross-user request of section 4.2 | API | Yes |
| NFR-07 | Same answer for a registered and an unknown email on login and on forgot password | API | Yes |
| NFR-08 | axe, WCAG 2.1 A and AA, 0 critical or serious violations on Home, Login, Register, Product details, Cart | UI | Yes |
| NFR-09 | axe rule `label` on Login, Register, Contact and the 2 Checkout steps that have a form (billing address, payment) | UI | Yes |
| NFR-10 | Tests tagged `@P1` on Chromium, Firefox, WebKit at 1366 × 900 pixels | UI | Yes |
| NFR-11 | Language menu lists 7 languages; DE shows "Kontakt" and "Einloggen" | UI | By hand, once |
| NFR-12 | Count of answers with status ≥ 500 during the end-to-end journey | UI | Yes |
| NFR-13 | 2 decimals on every price and total; totals equal Σ quantity × unit price | API and UI | Yes |
| NFR-14 | The 5 named actions show their message within 3 seconds | UI | Yes, inside the tests of those actions |
| NFR-15 | A URL that matches no route ends on `/` | UI | By hand, once |

### 2.2 Out of scope

| Out of scope | Reason |
| ----- | ----- |
| Everything SRS 1.2 lists as out of scope: Google sign-in, two-factor login, admin settings, the chat and shop-activity widgets, real payments, email delivery, PDF rendering quality, stock levels | SRS 1.2 gives the reason for each |
| Load, stress and endurance tests | The environment is a shared public demo (SRS 2.3) |
| Forgot password for a real account | It replaces the account's password (D15); it is run only for an unknown email or a throwaway account |
| Creating a product with no token (a criterion of API-22) | The product would appear in the shared catalog for every user (A7, section 3). The admin-token cases of API-22 are tested; this one case is listed as "not tested" in the traceability matrix |
| Deleting a brand or category that still has products (a criterion of API-20, FR-ADM-03) | It needs a product on a shared record (A7, section 3). Listed as "not tested" |
| Changes to seeded records, to the demo accounts or to other people's records | The brief and SRS 2.3 forbid it |
| Penetration testing beyond the requests named in NFR-06 and API-22 | Not authorised on a shared demo |
| Mobile viewports and real Safari | NFR-10 names three desktop engines |

## 3. Product risks

### 3.1 Scales

| Score | Impact: what a failure costs | Likelihood: how sure a failure is |
| ----- | ----- | ----- |
| 5 | A customer cannot finish the main journey, or an order, money or personal data is wrong or open to another person | A breach of the requirement was seen in the normal version (class "possible defect" in SRS 7.1) |
| 4 | A security control is absent with no loss shown yet, or a main-journey step fails for part of the users | Not measured yet; or a breach of the same kind was seen in a neighbouring function |
| 3 | A function gives a wrong result and a workaround exists | Many inputs, rules or steps; checked in part, no breach seen |
| 2 | A wrong or missing message, a wrong label, or a convenience function fails | Few rules; checked in task A7, no breach seen |
| 1 | No effect a user would notice | Static content |

Rules:

- **Risk score** = impact × likelihood. **P1**: 15 to 25. **P2**: 8 to 14. **P3**: 1 to 7.
- One risk is one event. The impact of one event is never multiplied by the likelihood of another.
- A difference of class "SRS gap" is behaviour the SRS now describes. It is not a breach and does not raise a likelihood; the design questions behind it are in section 3.4.
- The table is ordered by score, then by impact.

### 3.2 Risk table

Each risk is worded as a breach of the requirements it cites.

| ID | Risk | SRS IDs | Evidence | Impact (why) | Likelihood | Score | Priority |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| R-01 | A customer reads or changes another customer's data: sets the status of their order, downloads their invoice PDF, reads their favourite, sets the status of or replies to their message | NFR-06, API-14, API-15, API-16, API-17, API-22, FR-ACC-07 | D40, D41, D42, D43 | 5 (orders and personal data open to another person) | 5 | 25 | P1 |
| R-03 | Forgot password hands an account to anyone who knows its email: the password is replaced at once by the value the spec publishes, and that value logs in. The answer also tells which emails are registered | FR-AUTH-13, NFR-07 | D15, D5; `reset-password-check-output.txt` | 5 (an account and its personal data open to another person) | 5 | 25 | P1 |
| R-04 | An order is recorded that the customer did not place as intended: the same cart ordered twice gives 2 invoices, a refused order leaves an invoice behind, an empty cart is ordered with total 0 | FR-CHK-09, FR-CHK-11, API-13 | D35, D36, D37 | 5 (orders are wrong) | 5 | 25 | P1 |
| R-02 | A catalog record is created or changed by a caller with no token | API-22, API-20 | D44, D20 | 4 (a control is absent; the shared catalog can be changed by anyone, no order or personal data) | 5 | 20 | P1 |
| R-05 | An order is accepted with an incomplete billing address (no postal code, no state), or the address rule of API-13 is applied wrongly | FR-CHK-03, FR-CHK-04, API-13 | D34 | 4 (a check of the order data is absent) | 5 | 20 | P1 |
| R-06 | The payment step lets invalid payment data through: an unknown method, 0, 1, 7 or 13 installments, an enabled button with empty card fields, a method changed after the check | FR-CHK-05, FR-CHK-06, FR-CHK-07, FR-CHK-08, API-19 | D4, D38, D39 | 4 (a check is absent; payments are simulated, so no money is lost) | 5 | 20 | P1 |
| R-07 | A customer who stays longer than 300 seconds on a checkout page loses the order step: "Confirm" gets 401 and the page shows no error. The token rules (lifetime, refresh, logout) are broken | FR-AUTH-17, FR-AUTH-12, API-06, API-07, NFR-05 | D50, D24 | 4 (a main-journey step fails for part of the users) | 5 | 20 | P1 |
| R-08 | An error answer is a server error or shows internals: a database error with host and schema names, 500 on refresh with no token, 500 on a card order with empty details | NFR-12, API-18, FR-ACC-03 | D24, D25, D36 | 4 (internals are shown; no data lost) | 5 | 20 | P1 |
| R-09 | The UI is served over plain HTTP with no redirect | NFR-03 | D47 | 4 (a control is absent) | 5 | 20 | P1 |
| R-10 | The main journey (register, log in, find a product, cart, checkout, invoice) or one of its guard cases fails in one of the three engines | FR-AUTH-01, FR-AUTH-08, FR-AUTH-09, FR-CAT-01, FR-CAT-02, FR-PROD-01, FR-CART-01, FR-CART-03, FR-CART-04, FR-CART-06, FR-CHK-01, FR-CHK-02, FR-CHK-10, FR-ACC-07, API-01, API-02, API-04, API-08, API-10, API-11, NFR-10, NFR-13 | Completed in A7 on Chromium only (V42); Firefox and WebKit only loaded the home page (`design-checks-output.txt` E1) | 5 (the journey cannot be finished) | 3 | 15 | P1 |
| R-11 | Registration accepts or refuses the wrong people or passwords: exactly 18 years is refused, 76 to 90 years is accepted, a body with no date of birth is accepted, a malformed email is accepted by the API, the form names 6 characters where the rule is 8 | FR-AUTH-02, FR-AUTH-03, FR-AUTH-04, FR-AUTH-05, FR-AUTH-06, FR-AUTH-07, API-03 | D1, D2, D21, D22, D23 | 3 (wrong result; the customer can retry) | 5 | 15 | P1 |
| R-12 | The cart holds what the rules forbid: an out-of-stock product through the API, 100 items by adding 99 and then 1 | FR-PROD-04, FR-PROD-02, FR-CART-02, FR-CART-05, API-12 | D30, D31 | 3 (wrong result; the order step is not blocked) | 5 | 15 | P1 |
| R-13 | A search does not return every product whose name contains the term; a filter or a sort shows a product outside the filter or in the wrong order | FR-CAT-03, FR-CAT-04 to FR-CAT-10, FR-CAT-12, API-09 | D18 (search). Filters and sorts: checked, no breach (V22, V23) | 3 (wrong result; the product is found another way) | 5 | 15 | P1 |
| R-17 | A key page has a critical or serious accessibility violation, or a form field has no label | NFR-08, NFR-09 | Not measured yet | 3 (part of the users cannot use a page) | 4 | 12 | P2 |
| R-18 | An admin function that was not tried (product, category and user forms, message reply, reports) saves wrong data or fails | FR-ADM-02 to FR-ADM-10 | Not tried (SRS Q20); brand add, edit, delete and order status worked (V59, V60) | 3 (wrong result for the shop owner) | 4 | 12 | P2 |
| R-23 | An admin function or page is reached without the admin role, or a protected page without a session | FR-ADM-01, FR-AUTH-14, API-05, API-20 | Checked and refused: V11, V58, V61 | 5 (all users' data open) | 2 | 10 | P2 |
| R-15 | The contact form loses or wrongly accepts a message: 251 characters does nothing and says nothing, a guest message without an email is stored, the API accepts 49 characters | FR-CON-01 to FR-CON-06, API-17 | D3, D45, D46 | 2 (a message; no order or account affected) | 5 | 10 | P2 |
| R-24 | A page gives the wrong message or none: the empty change-password form names the current password instead of the required fields, an unknown product URL shows an empty page | FR-PROD-07, FR-ACC-04, NFR-14 | D14, D29 | 2 (a wrong or missing message) | 5 | 10 | P2 |
| R-25 | An admin screen shows something wrong: the Add User form shows the password as plain text, the order details label a date "Invoice Number" | FR-ADM-05, FR-ADM-10, NFR-04 | D13, D16 | 2 (a wrong label; the password is the one the admin is typing) | 5 | 10 | P2 |
| R-19 | Profile, favourites and invoice details show or save wrong data | FR-ACC-01, FR-ACC-02, FR-ACC-03, FR-ACC-06, FR-ACC-08, FR-PROD-05, FR-PROD-06, FR-CART-07, FR-CAT-14 | Checked in part: profile update worked (V48) | 3 (wrong result with a workaround) | 3 | 9 | P2 |
| R-21 | Catalog reads or the home page exceed the time limits | NFR-01, NFR-02 | 95th percentile 701 ms against 2 000 ms (V63), but 1 single call took 2 321 ms (`api-probe-run2.txt`); 1 home-page load took 4 489 ms against 5 seconds (`design-checks-output.txt` E1). NFR-02 is not measured yet | 3 (a page that takes longer than the limit; nothing is lost) | 3 | 9 | P2 |
| R-14 | The password is changed without the right current password, or to a weak or unconfirmed one | FR-ACC-04, FR-ACC-05 | Checked and refused: V16 | 4 (a control would be absent) | 2 | 8 | P2 |
| R-16 | A locked or disabled account logs in, or the lock counter does not follow the rule of 3 | FR-AUTH-10, FR-AUTH-11, FR-AUTH-15, FR-AUTH-16 | Checked, works as specified: V08, V09 | 4 (a control would be absent) | 2 | 8 | P2 |
| R-20 | A customer cannot download the PDF of an invoice once it is ready | FR-ACC-09 | Ready within 6 minutes in A7 (V47); the download itself was checked once | 2 (a convenience function) | 3 | 6 | P3 |
| R-22 | A convenience function fails: related products, compare, CO₂ sort, eco filter, rentals, 7 languages, unknown address, empty cart page, own messages, guest checkout through the API | FR-PROD-03, FR-CAT-11, FR-CAT-13, FR-CAT-15, FR-CAT-16, FR-CART-08, FR-AUTH-18, FR-ACC-10, NFR-11, NFR-15, API-21 | Checked, no breach: V24, V28, V46, V55, V65 | 2 (a convenience function) | 2 | 4 | P3 |

Count of possible defects: SRS 7.1 records 34 (31 checked in task A7, 3 seen in task A2: D3, D13, D16; D20 and D44 are the same defect). Each of them is cited by a risk above: 27 by a P1 risk, 7 by a P2 risk.

4 P1 requirements sit only under P2 risks: FR-AUTH-14, FR-ADM-01 and API-05 (R-23: the control held when checked) and FR-ACC-04 (R-14: the control held; R-24: a wrong message, D14). Each keeps the depth of a P1 requirement: section 3.3 goes by the priority of the requirement.

### 3.3 What a requirement and a risk get

| What | Test design | Automation | Engines | Run |
| ----- | ----- | ----- | ----- | ----- |
| A P1 requirement (42) | 1 positive case; the negative cases of its criteria; both sides of every limit. Cases of one requirement that differ only in their data are 1 table-driven test with 1 row per case, and each row is reported under its own title | Every case automated: at API level where the rule is in the API, at UI level where it is a screen rule | UI tests on Chromium, Firefox and WebKit. Exception: a test that places an order runs on Chromium only, except the end-to-end journey (section 7.1) | Every push |
| A P2 requirement (50) | 1 positive case and 1 negative or boundary case | Automated at API level; at UI level when the test needs fewer than 10 steps | Chromium | Every push |
| A P3 requirement (16) | 1 case | By hand, once; result recorded in `docs/10-test-cases.csv` | Chromium | Once before the test summary |
| Every possible defect cited by a P1 risk (27 of the 34 D-numbers) | 1 test that asserts what the requirement says (section 5), whatever the priority of the requirement | Automated | As for its requirement | Every push |
| A P1 risk | Its tests are designed and automated first, in the order of the table | — | — | — |

Not covered by this table: the cases listed as "not tested" in section 2.2.

### 3.4 Residual risks that are not tested

| # | Risk | Why it is not tested | Open question |
| - | ----- | ----- | ----- |
| N1 | A quantity above the stock is ordered, or two customers order the last item | A customer cannot see or set stock; changing a seeded product would change other people's data (SRS 1.2; review SRS-R1, finding 19) | — |
| N2 | Anyone who knows a cart ID can read, change and delete the cart with no token | The SRS states it as the behaviour (API-11); whether it is intended is not known. One API test shows it (`docs/03-data-model.md`, idea 7); it is no access-control test | Q36 |
| N3 | A total with a discount is wrong | No discount rule is known; FR-CART-03 and NFR-13 are tested with no discount only | Q41 |
| N4 | An order status is set to a value that should not follow the current one | No transition rule exists; no test may invent one | Q51 |
| N5 | A real customer cannot order with a real address | The API accepts only the made-up address of the lookup (SRS gap D33) | Q50 |
| N6 | A token issued before a password change keeps working until it expires | Described as the behaviour in FR-ACC-05 (SRS gap D26) | — |

### 3.5 Planned tests per P1 risk

Planning numbers by the AI, taken from the criteria of the cited requirements; the test plan (task B1) fixes the list. "Known defect" counts the tests that are expected to fail on the normal version (section 5).

| Risk | API tests | UI tests | Of these, known defect |
| ----- | ----- | ----- | ----- |
| R-01 | 6 (section 4.2) | 0 | 4 |
| R-03 | 2 | 1 | 2 |
| R-04 | 4 | 1 | 4 |
| R-02 | 3 | 0 | 2 |
| R-05 | 2 | 2 | 1 |
| R-06 | 2 | 3 | 3 |
| R-07 | 3 | 2 | 2 |
| R-08 | 3 | 0 | 2 |
| R-09 | 1 | 0 | 1 |
| R-10 | 6 | 14 | 0 |
| R-11 | 4 | 3 | 3 |
| R-12 | 2 | 2 | 2 |
| R-13 | 3 | 4 | 1 |
| P1 risks together | 41 | 32 | 27 |
| P2 and P3 risks (contact, admin, account, accessibility, timing) | 5 | 10 | 5 |
| **Planned total** | **46** | **42** | **32** |

The brief asks for at least 40 UI tests and 30 API tests. The API number is above that floor because 9 of the 13 P1 risks (R-01 to R-06, R-08, R-12, R-13) are rules of the API that a UI test cannot reach: the UI cannot send the request of "another customer", and it clamps a quantity that the API stores.

## 4. Test mix

| Level or type | What it checks | Planned amount | Tool | Risks | Task | Record |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| API tests | Status, body, validation, access control | Test plan, section 5 | Playwright Test, `request` | R-01 to R-16, R-21, R-23 | B6 | HTML and JSON report |
| UI functional tests | Screen rules, messages, navigation, state after an action | Test plan, section 5 | Playwright Test, page objects | R-03 to R-07, R-10 to R-19, R-23 to R-25 | B6 | HTML and JSON report |
| End-to-end journey | Register through the API, log in, search, add to cart, check out, find the invoice; counts answers ≥ 500 (NFR-12) | 1 test on 3 engines, counted in the UI tests | Playwright Test | R-10, R-08 | B6 | Report |
| Data-isolation tests | The cross-user requests of section 4.2 | 1 test per request of section 4.2, counted in the API tests | Playwright Test, project account as owner, 1 throwaway user | R-01 | B6 | Report |
| Transport checks | `http://` on the UI and the API → redirect; no `http://` request during the journey | 2 API tests; 1 check inside the journey | Playwright Test | R-09 | B6 | Report |
| Accessibility | axe on 5 pages (NFR-08) and the `label` rule on 5 form pages (NFR-09): 8 different pages | 1 test per page, counted in the UI tests | `@axe-core/playwright` | R-17 | B6 | Report with the violated rules |
| Cross-browser | The UI tests tagged `@P1` | On 3 engines | Playwright projects | R-10 and the UI tests of every P1 requirement | B6, B8 | Report per project |
| Long-running session tests | Token at 290 and 310 seconds; "Confirm" after 320 idle seconds | 3 tests, tag `@slow`, timeout 420 seconds, Chromium only, waiting by polling `GET /users/me` until 401 | Playwright Test, project `slow` | R-07 | B6 | Report |
| Timing checks | NFR-01 (30 requests) and NFR-02 (10 home-page loads on Chromium) | 2 tests, project `timing`, 1 worker, after the other projects | Playwright Test | R-21 | B6, B8 | Numbers in the execution report |
| Manual checks | The 16 P3 requirements, NFR-11, NFR-15 | 18 checks, once | Browser | R-20, R-22 | B8 | Column "Result" of `docs/10-test-cases.csv` |
| Exploratory sessions on the buggy version | Compare the buggy version with the normal one | 2 sessions of 45 minutes (charters 1 and 2), after the suite was run against the buggy version; charters 3 and 4 only while fewer than 5 defects are confirmed | Browser, DevTools, the suite pointed at the buggy URLs | All | B9 | 1 note file per session in `docs/evidence/`; defects in `docs/12-defect-summary.md` |
| Reviews (static testing) | An AI reviewer in a fresh context; I decide each finding | 5 rounds: SRS-R1, DESIGN-R1, STRATEGY-R1, PLAN-R1, TC-R1 | `qa-reviewer` agent | All | A3, A9, A10, B1, B4 | `docs/00-ai-review-log.md` |

The brief sets a minimum for the reviews (40 findings, 8 rejected). That is a minimum for grading, not a target of this strategy: a finding is rejected only when the evidence does not support it.

Charters of the exploratory sessions:

| # | Charter | Risks |
| - | ----- | ----- |
| 1 | Access control and login on the buggy version: what can a guest and a second customer reach? | R-01, R-02, R-03, R-23 |
| 2 | Cart and checkout: totals, quantities, address, payment, the placed order | R-04, R-05, R-06, R-12 |
| 3 | Catalog: search, filters, sort, paging, product details | R-13, R-10 |
| 4 | Registration, account and contact forms: validation and messages | R-11, R-15, R-19, R-24 |

### 4.1 Test design techniques

| Technique | Where | Values or rules |
| ----- | ----- | ----- |
| Boundary value analysis | Cart quantity (API-12) | 0, 1, 99, 100 items |
| | Age (FR-AUTH-05) | 18 years minus 1 day (refused), exactly 18 years (accepted), 75 years (accepted), 75 years plus 1 day (refused). 18 years plus 1 day is added because the app starts to accept only there (D22) |
| | Password length (FR-AUTH-03) | 7 and 8 characters |
| | Contact message (FR-CON-03, API-17) | 49, 50, 250, 251 characters; subject 120, 121 characters |
| | Profile (FR-ACC-03) | First name 40, 41; last name 20, 21; phone 24, 25 characters |
| | Order status message (API-22) | 4, 5, 50, 51 characters |
| | Price range (FR-CAT-10) | A product priced exactly at the minimum and exactly at the maximum is shown; the range is taken from a real price read through the API |
| | Token age (API-06) | 290 seconds (200) and 310 seconds (401): the two points the SRS fixes; the clock is the test's own, started at the login answer |
| | Not covered | Gift card number and code lengths (API-19): only the accepted format was checked in A7, so the limits are open; the registration field lengths other than first name (SRS Q45) |
| Equivalence partitioning | Search term (FR-CAT-03) | By position in a product name: a whole word, the start of a word, the end of a word, the inside of a word, no name; each in lower and upper case. Oracle: the expected list is computed from all products read through `GET /products`, and every product whose name contains the term must be returned. The class "end of a word" ("hammer" in "Sledgehammer") is where D18 lies |
| | Email (FR-AUTH-07) | Valid; the 4 malformed forms of the criterion (no `@`, `@@`, a space, no domain); duplicate |
| | Payment method (API-19) | Each of the 5 listed methods; 1 unknown method |
| | Caller (NFR-06) | No token, owner, another customer, admin |
| Decision table | Access control | Rules of section 4.2: caller × resource × action, 1 row per rule |
| | Payment check (API-19) | Method × details valid or invalid × installments (only for pay later): 1 rule per method with valid details, 1 per method with each invalid field |
| | Checkout step 2 (FR-CHK-01, FR-CHK-02) | Signed in or guest × cart filled: 2 rules |
| State transition | Login lock counter (FR-AUTH-11) | 0 → 1 → 2 → 3 (locked) by failed logins; any of 0, 1, 2 → 0 by a success; locked → 0 by an admin; locked stays locked on a correct password |
| | Token (API-06, API-07) | Issued → valid; valid → refreshed (the old one 401, the new one valid); valid → logged out (401); valid → older than 300 seconds (401 on use, but still accepted once by refresh) |
| | Cart (API-11, FR-CHK-11) | None → created → filled → emptied or deleted. After an order through the API the cart keeps its items; the UI deletes it (V42) |
| | Not modelled | Order status: the SRS has no transition rule (Q51). The 5 listed values and 1 value outside the list are partitions |

### 4.2 Cross-user requests (data isolation, NFR-06)

Customer B is a throwaway user; the owner is the project account. In every row the owner's own request answers 200 in the same test (positive control), and for a write the test reads the record again and checks that it is unchanged.

| # | Request by customer B | Expected | Live |
| - | ----- | ----- | ----- |
| 1 | `GET /invoices/{id}` of the owner; `GET /invoices` | 404; 0 of the owner's invoices | As expected (V50) |
| 2 | `GET /invoices/{number}/download-pdf` and `/download-pdf-status` | 403 or 404, no file | 200 with the file (D41) |
| 3 | `GET`, `PUT`, `PATCH`, `DELETE /users/{owner id}` | 404, 403, 403, 403; record unchanged | As expected (V49) |
| 4 | `GET` and `DELETE /favorites/{id}` of the owner | 404; favourite still exists | `GET` 200 (D42); `DELETE` 204 with nothing deleted |
| 5 | `GET /messages/{id}` of the owner; `PUT /messages/{id}/status`; `POST /messages/{id}/reply` | No message data; 403; 403; status and replies unchanged | Status changes, reply is stored (D43) |
| 6 | `PUT /invoices/{id}/status` of the owner's order | 403; status unchanged | 200 and the status changes (D40) |

Row 5 leaves customer B with a reply, so that user cannot be deleted (section 7.1).

## 5. Tests for behaviour that is already known to be wrong

SRS 7.1 records 34 possible defects in the normal version. The rule for them:

| Rule | Detail |
| ----- | ----- |
| The assertion states what the SRS requires | Never the wrong behaviour that was seen |
| The expected failure is marked as late as possible | The test first runs its arrange steps and its positive control as normal assertions. Only then it calls `test.fail()` with the D-number, followed by the 1 assertion that is expected to fail. A failure in the setup, in a locator or in the control therefore fails the test as an unexpected failure |
| The test carries the tag `@known-defect` and an annotation with the D-number | Used by the report script |
| It is reported as failed | Playwright gives such a test the outcome "expected", which the HTML report does not show as a failure. A script over the JSON report (`docs/evidence/tools/known-defects-report.js`, written in task B8) counts every test with the annotation under "failed, known defect" with its D-number. The execution report and the test summary use these numbers; such a test is never counted as passed |
| It tells when the app changes | A known-defect test that starts to pass turns the run red, so a fix is noticed |
| A possible defect is a defect only after I confirm it | Until then the reports say "possible defect" |

**Open decision S-1** (mine to take): how known failures are marked.

| Option | For | Against |
| ----- | ----- | ----- |
| A. `test.fail()` as above, plus the separate count (recommended by the draft) | A new failure is visible at once; the brief asks for a CI pipeline that is green on the last commit | Needs the report script, or the known failures (their number is in the test plan, section 5) look like passes in the HTML report |
| B. Plain red tests | Nothing can be mistaken for a pass | The pipeline is never green; a new failure hides among 32 red tests |

## 6. Proof that the tests can fail

| Measure | Target | Record |
| ----- | ----- | ----- |
| Each new test that is expected to pass is run once with a wrong expected value and must fail | 100 percent of those tests | Column "Shown to fail" of `docs/10-test-cases.csv`: the date and the wrong value used |
| Each known-defect test has a proof of its own, because it fails with any expected value | 100 percent of those tests: (1) its positive control passes; (2) the failure message shows the wrong value recorded in A7; (3) where a state that meets the requirement can be built, the assertion passes on it (for example the owner's own request) | Same column, with the D-number |
| The suite is run against the buggy version | At least 5 tests fail there that pass on the normal version; each failure is traced to a defect report or explained | `docs/11-execution-report.md` |
| No API answer is replaced by a canned one in a test that counts for a requirement | 0 such tests (ADR 0002, decision 3) | Search of `tests/` for `page.route`; tests tagged `@mocked` are listed |

## 7. Environment, data and tools

| Topic | Decision | Source |
| ----- | ----- | ----- |
| Tool | Playwright Test with JavaScript, `@axe-core/playwright` | ADR 0001 |
| Accounts | Own customer account for positive flows and as the owner in isolation tests; throwaway users for anything that can damage an account; demo admin only on records the run created | ADR 0002, decision 1 |
| Session | One form login in the setup project; a stored login is used for at most 200 seconds | ADR 0002, decision 2 |
| Test data | Made through the API, removed in teardown, unique names, no fixed seeded IDs or counts | ADR 0002, decision 3 |
| Reset | The demo database is reset about every hour, shortly after the full hour (2 observations). A full run starts only when it can end 5 minutes before the full hour (E9) | `reset-observed.txt`; ADR 0002 |
| Configuration | URLs and credentials from `.env`; secrets in CI secrets | CLAUDE.md, rule 3 |
| CI | GitHub Actions, HTML report as an artifact | Task B7 |

### 7.1 Data budget of one full run

What a run leaves in the shared demo until the next reset. The execution report gives the real numbers of each run.

| Left behind | From | Budget per full run |
| ----- | ----- | ----- |
| Orders | API tests of R-04, R-05, R-06 (about 12, including the invoices that the known defects D34 to D37 leave); the owner's order for the isolation tests (1); UI: the end-to-end journey on 3 engines (3), the checkout tests on Chromium only (about 6); 1 retry on CI | At most 30 |
| Contact messages | Boundary cases of 50 and 250 characters, guest and customer message, attachment, D3 and D45 (accepted live), the owner's message for the isolation test | At most 10 |
| Users that cannot be deleted | Customer B after the reply test (1 per run); a throwaway user of a UI test that had to place its own order | At most 6 |
| Carts, favourites, brands, categories, other throwaway users | — | 0: removed in teardown |

The budget holds per hour, between two resets, for all runs together (full runs and the single-file runs of task B6); the fixtures count it in a file that is kept until the admin record's `created_at` changes. At most 2 full runs are started per hour. For comparison: all users of the demo together placed 20 orders in the 42 minutes after a reset (`reset-observed.txt`).

## 8. Entry, suspension and exit criteria

### 8.1 Entry: test execution may start when

| # | Criterion | How it is measured |
| - | ----- | ----- |
| E1 | SRS sections 2 to 5 contain 0 `<TBD` markers, and every `[verify]` left in a P1 requirement is named by an open question of SRS 6.2 or by the "not tested" list of section 2.2 | `docs/evidence/tools/trace-check.js` (written in task B3) |
| E2 | 100 percent of the P1 requirements have at least 1 test case in `docs/10-test-cases.csv` | `trace-check.js` |
| E3 | The UI home page and `GET /products` answer 200 | Setup project |
| E4 | The project account logs in through the form and `/account` is shown; the admin account logs in through the API | Setup project |
| E5 | All 10 variables of `.env.example` are set | Setup project stops and names the missing variable |
| E6 | The 3 smoke tests pass on Chromium: login (FR-AUTH-08), home page list (FR-CAT-01), `GET /products` (API-08), tagged `@smoke`; their TC IDs are fixed in task B3 | `npm run test:smoke` |
| E7 | Each of the 34 possible defects has my decision (confirmed, or changed to another class) | A table in `docs/00-ai-review-log.md` with 34 rows and no empty decision |
| E8 | Strategy v2 is confirmed, S-1 is decided, and no finding of SRS-R1, DESIGN-R1, STRATEGY-R1, PLAN-R1 or TC-R1 is without my confirmation | `docs/00-ai-review-log.md`: the "Decision status" of each round |
| E9 | A full run starts no later than 60 minutes minus the measured time of a full run minus 5 minutes after the full hour; until that time is measured, no later than minute 30. A single file starts no later than minute 55 | Setup project reads the clock |

### 8.2 Suspension and resumption

| # | A run is stopped, or declared invalid, when | Measured | Resume when |
| - | ----- | ----- | ----- |
| S1 | More than 10 percent of all requests of the run so far answer with 5xx (other than the known `GET /users/refresh` 500, D24) or with a Cloudflare challenge page | A reporter counts over the whole run, not only in the setup | E3 and E4 pass again, at the earliest 10 minutes later |
| S2 | The admin record's `created_at` differs between the start and the end of the run: the run is invalid | Setup and teardown of the run | Immediately, if E9 holds |
| S3 | The project account or the admin account answers 423 or 403 at login | Setup project | Project account locked: the admin sets its `failed_login_attempts` to 0 (it is the project's own account). Admin account locked or disabled: after the next reset |
| S4 | The project account answers 401 at login and 409 at registration: someone else replaced its password (R-03 makes this possible for anyone) | Setup project | After the next reset, when setup registers it again |
| S5 | The data budget of section 7.1 is reached during a run | Counter in the fixtures | Next run, after the cause is found |

At most 3 repeats per day. A suspended or invalid run is listed in the execution report with its cause; it is not one of the 3 runs of X7.

### 8.3 Exit: testing is finished when

| # | Criterion | Target |
| - | ----- | ----- |
| X1 | P1 requirements with at least 1 executed automated test, and executed cases among those planned for them in `docs/10-test-cases.csv` | 100 percent (42 of 42 requirements; all planned cases), except the 2 cases of section 2.2 |
| X2 | P2 requirements with at least 1 executed test | At least 90 percent (45 of 50) |
| X3 | P3 requirements with 1 recorded manual check | At least 80 percent (13 of 16) |
| X4 | NFR measures of section 2.1 that were run and have a recorded result (met, or not met with a D-number) | 15 of 15 |
| X5 | Failed tests with no ID | 0. Every failed test names a D-number of SRS 7.1 (possible defect of the normal version) or a `BUG-nn` |
| X6 | UI tests tagged `@P1` on Chromium, Firefox and WebKit | The same result on all 3 engines, or a defect logged for the difference |
| X7 | Flaky tests over 3 valid full runs with no code change in between. Flaky = different results over the 3 runs, or passed only on a retry in any run | 0 flaky tests that are neither fixed nor quarantined with a reason; every one is explained in the execution report |
| X8 | Accessibility | 0 critical or serious axe violations on the pages of NFR-08 and NFR-09, or 1 defect logged per violated rule |
| X9 | Defects from the buggy version | At least 5 reported, each with steps, expected and actual result, evidence, severity and SRS ID |
| X10 | Run time on CI | Projects `api`, `chromium`, `firefox`, `webkit` together at most 15 minutes; the `slow` and `timing` projects at most 8 minutes more |
| X11 | Secrets in the repository | 0 hits of `docs/evidence/tools/secret-scan.js` (written in task B7): the values of `.env` and token-shaped strings, over every commit |
| X12 | Confirmed defects of severity "critical" without an issue | 0 |

### 8.4 Go or no-go

The test summary (task B11) gives a recommendation by this rule:

| Recommendation | When |
| ----- | ----- |
| No-go | At least 1 confirmed defect of severity critical is open in the normal version, or a P1 requirement has no executed test |
| Go with conditions | No critical defect is open; at least 1 major defect is open; each is listed with its workaround |
| Go | X1 to X12 are met and no critical or major defect is open |

With what task A7 found (R-01, R-03, R-04), the expected recommendation for the normal version is "no-go" unless I overrule the class of those possible defects.

## 9. Defects

| Topic | Rule |
| ----- | ----- |
| Where | GitHub Issues, ID `BUG-nn`; summary in `docs/12-defect-summary.md` |
| Fields | Title, environment (normal or buggy), steps, expected result with SRS ID, actual result, evidence, severity, priority |
| Severity | From the impact scale of section 3.1: impact 5 = critical; 4 = major; 3 = minor; 2 and 1 = trivial. Examples: D40 critical, D25 and D47 major, D18 minor, D13 trivial |
| Priority | Order of fixing: 1 = before release (critical, and major on a P1 requirement); 2 = next release; 3 = when convenient |
| Normal version | The 34 possible defects stay "possible" in the SRS until I confirm each (E7). A confirmed one gets a `BUG-nn` issue when its severity is critical or major; the others stay in the SRS table with their D-number |
| Buggy version | Defects are searched with the 4 charters by comparing with the normal version; a difference is a defect only when a requirement says which side is right |

## 10. Risks to the testing itself

| ID | Risk | Response | Source |
| ----- | ----- | ----- | ----- |
| TR-01 | The shared database is reset during a run | E9; S2; setup re-registers the account | `docs/02-architecture.md` T1 |
| TR-02 | Other users change the data | Expected values are computed from the API at run time | T2 |
| TR-03 | A token expires inside a test | Test timeout 60 seconds; a stored login is used for at most 200 seconds | T3 |
| TR-04 | A test locks or damages the project account | Throwaway users for every negative login and password test | T4 |
| TR-05 | Orders, messages and some users cannot be deleted | Data budget of section 7.1; S5 | T5, T14 |
| TR-06 | Cloudflare blocks the CI runner | At most 4 workers; S1; `[verify]` in task B7 | T6 |
| TR-07 | Another user of the demo locks the project or admin account (3 wrong logins), or replaces its password through forgot password | S3 and S4; the run stops before it creates data | T15; R-03 |
| TR-08 | The AI writes a test that passes for the wrong reason | Section 6; I read every test before it is committed, and the commit message of a test says so | Brief, rule 1 |
| TR-09 | The AI invents a selector, a message or an endpoint | CLAUDE.md section 4; every expected text is quoted from the SRS | CLAUDE.md |
| TR-10 | A known-defect mark hides a broken test | Section 5: the mark comes after the controls; section 6, row 2 | STRATEGY-R1, finding 22 |

## 11. Measures reported at the end

| Measure | Formula |
| ----- | ----- |
| Requirement coverage per priority | Requirements with at least 1 executed test ÷ requirements of that priority |
| Pass rate | Passed ÷ executed; "failed, known defect" and "failed, new" are shown as separate numbers and never added to "passed" |
| Flaky tests | Count by the definition of X7 |
| Defects | Count by severity and by area, normal and buggy version separately |
| Data left in the demo | Orders, messages and users per run against the budget |
| AI review yield | Findings accepted, changed and rejected per round |

## 12. Open points

| # | Point | Closed in |
| - | ----- | ----- |
| 1 | Decision S-1: how known failures are marked | Before task B5 (E8) |
| 7 | The checks of this document (score, priority, order, every requirement under a risk, every possible defect cited, banned words) | `node docs/evidence/tools/strategy-check.js`, run again after every change |
| 2 | My decision on each of the 34 possible defects | Before test execution (E7) |
| 3 | Whether Cloudflare challenges the CI runner | Task B7 |
| 4 | The limits of NFR-01, NFR-02 and NFR-14 are assumptions with no stakeholder behind them | Stays open; stated in the test summary |
| 5 | Whether the reset runs every hour on every day | Execution report, task B8 |
| 6 | The planning numbers of section 3.5 | Replaced by the real list in the test plan (task B1) |
