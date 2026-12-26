# Toolshop — UI tests shown to fail with a wrong expected value v1.1

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | 40 UI tests (Chromium) run as mutated copies; 38 failed at the changed line, 1 still passed (TC-CHK-008, section 3), 1 not proven (TC-CHK-023, section 4) | CLAUDE.md section 7, rule "A new test must be shown to fail when the expected value is wrong before it is trusted" |
| 1.1 | 2026-12-26 | After the correction of `fillBilling` and of TC-CHK-008 (section 7): both open tests failed at the changed line. 40 of 40 UI tests are now shown to fail | Sections 3, 4 and 6 of v1.0 |

## 1. Method

1. Each file of `tests/ui/` (7 spec files and `auth.setup.js`) was copied to a temporary folder `proof/ui/`; in the copy, ONE expected value of the assertion that checks the requirement of each test was made wrong (text, count, amount, URL pattern, enabled or disabled). Actions, test data and setup were not changed, and the real test files were not edited. Tests whose titles are built in a loop got 1 change for all tests of the loop (3 loops: 3, 3 and 6 tests).
2. For the 3 tests marked with `knownDefect(...)` (TC-AUTH-062, TC-AUTH-070, TC-CAT-049) the proof is different: the `knownDefect` call was removed in the copy and the assertions were kept, so the test must fail on the known defect itself.
3. Where an element changes after an action (a removed cart line, the next page), the change was put on a value that is never true on the working app (an amount + 1, another text), not on a state that is true for a moment before the page updates.
4. The copies were run against the normal version of the live app with a separate Playwright config (project `setup`, then project `proof-ui` with Desktop Chrome and a viewport of 1366 × 900 pixels, 2 workers, 0 retries, trace, screenshot and video off). The result was read from the JSON report and the folder `proof/` was deleted afterwards.
5. A result counts as "Failed" only when the failure location in the JSON report is the changed line of the copy (for a `knownDefect` test: the assertion after the removed call). A test that stopped at another place was run once more.

| Item | Value |
| ----- | ----- |
| Run 1: all 40 tests | 2026-12-26, 16:06:38 to 16:15:14 UTC (516 seconds) |
| Run 2: the 6 tests of run 1 that stopped before the changed line | 2026-12-26, 16:15:48 to 16:17:16 UTC (88 seconds) |
| Run 3: second change for TC-CHK-008 | 2026-12-26, 16:21:24 to 16:21:35 UTC (10 seconds) |
| Diagnostic for TC-CHK-008 (temporary file in `proof/ui/`, 3 visits of checkout step 3, no mutated test) | 2026-12-26, 16:18:05 to 16:20:40 UTC |
| Tool | Playwright Test 1.66.1, Chromium, JSON reporter |
| Tests | 40 tests in 7 files (a11y.ui.spec.js 2, account.ui.spec.js 2, admin.ui.spec.js 7, auth.ui.spec.js 12, cart.ui.spec.js 4, catalog.ui.spec.js 6, checkout.ui.spec.js 7) |
| Result | 38 of 40 failed at the changed line (34 in run 1, 4 in run 2); 1 still passed (TC-CHK-008; it failed with a second change, section 3); 1 not proven (TC-CHK-023: both runs stopped before the changed line, section 4) |
| Test with a conditional skip | TC-PROD-011 was not skipped: the catalog had a product with `in_stock` = false, the test ran and failed at the changed line |
| Limit of the method | 1 expected value per test was changed. TC-AUTH-024 checks 12 messages in a loop: the first message was changed, the other 11 were not |
| Secrets | Emails are replaced by `[email]` in the error lines; no password, token or value of `.env` is in this file |

## 2. Result per test

"Error line" is the first line of the failure message followed by its expected and received lines (for `toBeVisible`: the locator first), cut at 120 characters. "(rerun)" means the result of run 2; the reason is in section 4.

| Test case ID | Requirement | File | What was changed in the copy | Result with the wrong value | Error line |
| ----- | ----- | ----- | ----- | ----- | ----- |
| TC-ACC-008 | FR-ACC-04 | `account.ui.spec.js` | message "… does not matches with the password." → "… does not match with the password." | Failed | `Error: expect(locator).toBeVisible() failed; Locator: getByText('Your current password does not match with the password…` |
| TC-ACC-012 | FR-ACC-07 | `account.ui.spec.js` | expected count of rows with the invoice number 1 → 2 | Failed (rerun) | `Error: expect(locator).toHaveCount(expected) failed; Expected: 2; Received: 1; Locator: getByRole('row').filter({ hasTe…` |
| TC-ADM-001 | FR-ADM-01 | `admin.ui.spec.js` | expected URL pattern `/auth/login` → `/auth/register` (1 change for the 3 tests of the loop) | Failed | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/auth\/register$/; Received string: "https://practi…` |
| TC-ADM-002 | FR-ADM-01 | `admin.ui.spec.js` | expected URL pattern `/auth/login` → `/auth/register` (1 change for the 3 tests of the loop) | Failed | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/auth\/register$/; Received string: "https://practi…` |
| TC-ADM-003 | FR-ADM-01 | `admin.ui.spec.js` | expected URL pattern `/auth/login` → `/auth/register` (1 change for the 3 tests of the loop) | Failed | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/auth\/register$/; Received string: "https://practi…` |
| TC-ADM-004 | FR-ADM-01 | `admin.ui.spec.js` | expected URL pattern `/auth/login` → `/auth/register` (1 change for the 3 tests of the loop) | Failed (rerun) | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/auth\/register$/; Received string: "https://practi…` |
| TC-ADM-005 | FR-ADM-01 | `admin.ui.spec.js` | expected URL pattern `/auth/login` → `/auth/register` (1 change for the 3 tests of the loop) | Failed (rerun) | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/auth\/register$/; Received string: "https://practi…` |
| TC-ADM-006 | FR-ADM-01 | `admin.ui.spec.js` | expected URL pattern `/auth/login` → `/auth/register` (1 change for the 3 tests of the loop) | Failed (rerun) | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/auth\/register$/; Received string: "https://practi…` |
| TC-ADM-007 | FR-ADM-01 | `admin.ui.spec.js` | page title "Sales over the years" → "Sales over the months" | Failed | `Error: expect(locator).toHaveText(expected) failed; Expected: "Sales over the months"; Received: "Sales over the years"…` |
| TC-AUTH-023 | FR-AUTH-01 | `auth.ui.spec.js` | status of `POST /users/register` 201 → 200 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 200; Received: 201` |
| TC-AUTH-024 | FR-AUTH-02 | `auth.ui.spec.js` | first of the 12 messages "First name is required" → "First name is mandatory" | Failed | `Error: First name is mandatory; Locator: getByText('First name is mandatory', { exact: true }); expect(locator).toBeVis…` |
| TC-AUTH-055 | FR-AUTH-13 | `auth.ui.spec.js` | message "Email is required" → "Email is mandatory" | Failed | `Error: expect(locator).toBeVisible() failed; Locator: getByText('Email is mandatory', { exact: true }); Expected: visib…` |
| TC-AUTH-056 | FR-AUTH-08 | `auth.ui.spec.js` | expected URL pattern `/account` → `/account/profile` | Failed | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/account\/profile$/; Received string: "https://prac…` |
| TC-AUTH-057 | FR-AUTH-09 | `auth.ui.spec.js` | message "Invalid email or password" → "Invalid email or passwords" | Failed | `Error: expect(locator).toHaveText(expected) failed; Expected: "Invalid email or passwords"; Received: "Invalid email or…` |
| TC-AUTH-062 | FR-AUTH-12 | `auth.ui.spec.js` | `knownDefect(D52)` call removed, assertions unchanged (status 401) | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 401; Received: 200` |
| TC-AUTH-063 | FR-AUTH-14 | `auth.ui.spec.js` | expected URL pattern `/auth/login` → `/auth/register` (1 change for the 6 tests of the loop) | Failed | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/auth\/register$/; Received string: "https://practi…` |
| TC-AUTH-064 | FR-AUTH-14 | `auth.ui.spec.js` | expected URL pattern `/auth/login` → `/auth/register` (1 change for the 6 tests of the loop) | Failed | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/auth\/register$/; Received string: "https://practi…` |
| TC-AUTH-065 | FR-AUTH-14 | `auth.ui.spec.js` | expected URL pattern `/auth/login` → `/auth/register` (1 change for the 6 tests of the loop) | Failed | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/auth\/register$/; Received string: "https://practi…` |
| TC-AUTH-066 | FR-AUTH-14 | `auth.ui.spec.js` | expected URL pattern `/auth/login` → `/auth/register` (1 change for the 6 tests of the loop) | Failed | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/auth\/register$/; Received string: "https://practi…` |
| TC-AUTH-067 | FR-AUTH-14 | `auth.ui.spec.js` | expected URL pattern `/auth/login` → `/auth/register` (1 change for the 6 tests of the loop) | Failed | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/auth\/register$/; Received string: "https://practi…` |
| TC-AUTH-068 | FR-AUTH-14, FR-ADM-01 | `auth.ui.spec.js` | expected URL pattern `/auth/login` → `/auth/register` (1 change for the 6 tests of the loop) | Failed | `Error: expect(page).toHaveURL(expected) failed; Expected pattern: /\/auth\/register$/; Received string: "https://practi…` |
| TC-AUTH-070 | NFR-08 | `a11y.ui.spec.js` | `knownDefect(D53)` call removed, assertions unchanged (no critical or serious violation) | Failed | `Error: expect(received).toEqual(expected) // deep equality; - Array []; + Array [; + Object {; + "first": ".btn-outline…` |
| TC-CART-001 | FR-CART-01, NFR-14 | `cart.ui.spec.js` | cart quantity in the header "1" → "2" | Failed | `Error: expect(locator).toHaveText(expected) failed; Expected: "2"; Received: "1"; Locator: getByTestId('cart-quantity')` |
| TC-CART-003 | FR-CART-03, NFR-13 | `cart.ui.spec.js` | expected cart total + 1 | Failed | `Error: expect(locator).toHaveText(expected) failed; Expected: "$41.31"; Received: "$40.31"; Locator: getByTestId('cart-…` |
| TC-CART-004 | FR-CART-04, NFR-14 | `cart.ui.spec.js` | expected line price after the change + 1 | Failed | `Error: expect(locator).toHaveText(expected) failed; Expected: "$43.45"; Received: "$42.45"; Locator: getByRole('row').f…` |
| TC-CART-008 | FR-CART-06, NFR-14 | `cart.ui.spec.js` | expected cart total after the removal + 1 | Failed | `Error: expect(locator).toHaveText(expected) failed; Expected: "$13.01"; Received: "$12.01"; Locator: getByTestId('cart-…` |
| TC-CAT-001 | FR-CAT-01 | `catalog.ui.spec.js` | expected count of product cards 9 → 10 | Failed | `Error: expect(locator).toHaveCount(expected) failed; Expected: 10; Received: 9; Locator: getByTestId(/^product-[0-9A-Z]…` |
| TC-CAT-002 | FR-CAT-02 | `catalog.ui.spec.js` | expected overlap of page 1 and page 2: [] → [first card of page 1] | Failed | `Error: expect(received).toEqual(expected) // deep equality; - Array [; - "01MASH9RWKNYZXW4RECEBDNVP2",; - ]; + Array []` |
| TC-CAT-005 | FR-CAT-03 | `catalog.ui.spec.js` | expected term in every shown name "hammer" → "pliers" | Failed | `Error: expect(received).toContain(expected) // indexOf; Expected substring: "pliers"; Received string: " claw hammer wi…` |
| TC-CAT-013 | FR-CAT-08 | `catalog.ui.spec.js` | expected cards outside the category: [] → [first shown card] | Failed | `Error: expect(received).toEqual(expected) // deep equality; - Array [; - "01MASH9RWW7CZ9YHA38220TNMK",; - ]; + Array []` |
| TC-CAT-049 | NFR-08 | `a11y.ui.spec.js` | `knownDefect(D53)` call removed, assertions unchanged (no critical or serious violation) | Failed | `Error: expect(received).toEqual(expected) // deep equality; - Array []; + Array [; + Object {; + "first": "#language",;…` |
| TC-CHK-001 | FR-CHK-01 | `checkout.ui.spec.js` | expected count of the button `proceed-2` 0 → 1 | Failed | `Error: expect(locator).toHaveCount(expected) failed; Expected: 1; Received: 0; Locator: getByTestId('proceed-2')` |
| TC-CHK-003 | FR-CHK-02 | `checkout.ui.spec.js` | button `proceed-2`: `toBeEnabled` → `toBeDisabled` | Failed | `Error: expect(locator).toBeDisabled() failed; Expected: disabled; Received: enabled; Locator: getByTestId('proceed-2')` |
| TC-CHK-008 | FR-CHK-03 | `checkout.ui.spec.js` | corrected test (section 7): button `proceed-3` with State still empty: `toBeDisabled` → `toBeEnabled` | Failed | `Error: expect(locator).toBeEnabled() failed; Expected: enabled; Received: disabled` |
| TC-CHK-008, first version | FR-CHK-03 | `checkout.ui.spec.js` | button `proceed-3` after State is emptied: `toBeDisabled` → `toBeEnabled` | Still passed (rerun) | no error: the test passed with the wrong value (section 3) |
| TC-CHK-008, second change | FR-CHK-03 | `checkout.ui.spec.js` | button `proceed-3` after State is emptied: `toBeDisabled()` → `toBeEnabled({ timeout: 1 })` (1 check, no retry) | Failed | `Error: expect(locator).toBeEnabled() failed; Expected: enabled; Received: disabled; Locator: getByTestId('proceed-3')` |
| TC-CHK-012 | FR-CHK-05 | `checkout.ui.spec.js` | fifth payment method "Gift Card" → "Gift Voucher" | Failed | `Error: expect(locator).toHaveText(expected) failed; - "Gift Voucher",; + "Gift Card",` |
| TC-CHK-023 | FR-CHK-08 | `checkout.ui.spec.js` | after the correction of `fillBilling` (section 7): message "Payment was successful" → "Payment was not successful" | Failed | `Error: expect(locator).toHaveText(expected) failed; Expected: "Payment was not successful"; Received: "Payment was successful"` |
| TC-CHK-023, first 2 runs | FR-CHK-08 | `checkout.ui.spec.js` | message "Payment was successful" → "Payment was succesful" | Not proven: 2 runs stopped before the changed line | `Test timeout of 60000ms exceeded.` (section 4) |
| TC-CHK-025 | FR-CHK-09, FR-CHK-11, NFR-14 | `checkout.ui.spec.js` | expected count of cart lines after the order 0 → 1 | Failed | `Error: expect(locator).toHaveCount(expected) failed; Expected: 1; Received: 0; Locator: getByTestId('product-title')` |
| TC-CHK-027 | FR-CHK-09, FR-CHK-10, FR-ACC-07, FR-AUTH-08, FR-CAT-03, FR-PROD-01, FR-CART-01, FR-CART-03, NFR-03, NFR-10 | `checkout.ui.spec.js` | expected total in the invoice row + 1 | Failed | `Error: expect(locator).toContainText(expected) failed; Expected substring: "$29.30"; Received string: "INV-2026000014Ev…` |
| TC-PROD-001 | FR-PROD-01, API-10 | `catalog.ui.spec.js` | expected unit price + 1 | Failed | `Error: expect(locator).toHaveText(expected) failed; Expected: "15.15"; Received: "14.15"; Locator: getByTestId('unit-pr…` |
| TC-PROD-011 | FR-PROD-04 | `catalog.ui.spec.js` | button `add-to-cart`: `toBeDisabled` → `toBeEnabled` | Failed | `Error: expect(locator).toBeEnabled() failed; Expected: enabled; Received: disabled; Locator: getByTestId('add-to-cart')` |

## 3. Tests that still passed

1 test: TC-CHK-008 (FR-CHK-03), `tests/ui/checkout.ui.spec.js` line 50.

| Item | Value |
| ----- | ----- |
| First result (run 1) | No result: timeout of 60 seconds inside `fillBilling`, before the changed line (section 4) |
| Result of the change `toBeDisabled()` → `toBeEnabled()` (run 2) | Still passed (4.9 seconds) |
| Result of the second change `toBeDisabled()` → `toBeEnabled({ timeout: 1 })`, 1 check without retry (run 3) | Failed at line 50: `Expected: enabled; Received: disabled` |

Why it passed. The diagnostic repeated the steps of the test and read the page every 40 milliseconds (times since the start of the test):

| Time | Event |
| ----- | ----- |
| 5458 ms | Postal code and House number are typed |
| 5749 ms and 5753 ms | The app sends 2 requests `GET /postcode-lookup` |
| 6164 ms | First answer 200: Street, City and State are filled, `proceed-3` is enabled, `fillBilling` returns |
| 6199 ms | The test empties State |
| 6218 ms | State is empty and `proceed-3` is disabled (the state that FR-CHK-03 requires) |
| 6367 ms | Second answer 200 of `GET /postcode-lookup` |
| 6406 ms | State is filled again by the app and `proceed-3` is enabled; no further change in the next 12 seconds |

| Question | Answer |
| ----- | ----- |
| Does the working app disable the button when State is emptied? | Yes: seen in the diagnostic (6218 ms) and in run 3 |
| Why did the wrong value pass? | A web-first assertion retries for 10 seconds. The second lookup answer fills State again about 0.2 seconds after the test emptied it, the button becomes enabled and `toBeEnabled()` is true |
| What does the real assertion prove? | Only that `proceed-3` was disabled at one moment after `state.fill('')`. It does not prove that State was still empty at that moment, and the test ends with State filled and the button enabled |
| Would the real test pass on an app that ignores an empty State? | Not by this path: the button would stay enabled and `toBeDisabled()` would fail after 10 seconds. This was reasoned from the timeline, not run `[verify]` |
| Risk for the real test | A false failure on the working app when the second lookup answer arrives between `state.fill('')` and the first check of `toBeDisabled()` (not seen in these runs) `[verify]` |

Suggested stronger assertion (not applied; the real test was not edited; not run `[verify]`): wait until every `GET /postcode-lookup` of the app is answered before State is emptied, and tie the disabled button to the empty field.

```js
// before checkout.toAddress(): count the lookups that are still open
let openLookups = 0;
userPage.on('request', (r) => { if (r.url().includes('/postcode-lookup')) openLookups++; });
userPage.on('requestfinished', (r) => { if (r.url().includes('/postcode-lookup')) openLookups--; });
userPage.on('requestfailed', (r) => { if (r.url().includes('/postcode-lookup')) openLookups--; });
// ... fillBilling and the positive control as now ...
await expect.poll(() => openLookups).toBe(0);   // no late answer can fill State again
await checkout.state.fill('');
await expect(checkout.proceed3).toBeDisabled();
await expect(checkout.state).toHaveValue('');   // State is still empty: the disabled button belongs to the empty field
```

With this change the copy with `toBeEnabled()` has to fail after the 10 seconds of the assertion timeout.

## 4. Results that are not a clean proof

| Test case ID | Run | Where the test stopped | Cause | Outcome |
| ----- | ----- | ----- | ----- | ----- |
| TC-ACC-012 | 1 | Timeout of 60 seconds in `customers.create` (`src/api/client.js` line 14) | `POST /users/register` gave no answer | Run 2: failed at the changed line |
| TC-ADM-004 | 1 | Timeout of 60 seconds in `customers.create` (`src/api/client.js` line 14) | `POST /users/register` gave no answer | Run 2: failed at the changed line |
| TC-ADM-005 | 1 | `Error: register answered 500` (`src/api/client.js` line 37) | `POST /users/register` → 500 | Run 2: failed at the changed line |
| TC-ADM-006 | 1 | `Error: register answered 500` (`src/api/client.js` line 37) | `POST /users/register` → 500 | Run 2: failed at the changed line |
| TC-CHK-008 | 1 | Timeout of 60 seconds in `fillBilling` (`src/pages/checkout.page.js` line 35) | No answer 200 of `GET /postcode-lookup` arrived within the test timeout; in the diagnostic the app sent no such request (table below) | Run 2: still passed (section 3) |
| TC-CHK-023 | 1 and 2 | Timeout of 60 seconds in `fillBilling` (`src/pages/checkout.page.js` line 35), reached from line 62 of the test | No answer 200 of `GET /postcode-lookup` arrived within the test timeout; in the diagnostic the app sent no such request (table below) | **Not proven**: the changed line 66 was never reached. A third run was not made (limit of this task: 1 rerun per test). The test leaves 1 anonymous cart, no order and no user |
| TC-ACC-008 | 1 | Failed at the changed line 19 (counts as proof); second error: teardown of the fixture `customers` exceeded the timeout of 60 seconds | `DELETE /users/{id}` was not answered in time | Proven; 1 user left (section 5) |

The 4 stops in `customers.create` happened between 16:07:37 and 16:09:25 UTC. A run of the main suite by another session wrote `test-results/.last-run.json` at 16:10:11 UTC.

Cause of the stops in `fillBilling`, seen in 2 of the 3 diagnostic visits (times since the start of the test):

| Time | Event |
| ----- | ----- |
| 3119 ms to 4588 ms | The app sends 5 requests `GET /users/me`; 3 are answered before step 3 is open |
| 4589 ms | Step 3 is open |
| 4629 ms | Postal code and House number are typed |
| 4725 ms | Answer 200 of `GET /users/me`; at 4726 ms Postal code and House number are empty again |
| 4726 ms to 24602 ms | No request `GET /postcode-lookup` is sent. `fillBilling` waits for a lookup answer without a time limit of its own; its 3 attempts are never used, because the check of the fields comes after that wait |

| Item | Value |
| ----- | ----- |
| Kind of weakness | A false failure (timeout) on the working app, not a pass on a broken app |
| Real tests that call `fillBilling` | TC-CHK-008, TC-CHK-012, TC-CHK-023, TC-CHK-025, TC-CHK-027 |
| Seen in this session | 5 times in 10 calls with the steps of the real tests (TC-CHK-008 run 1, TC-CHK-023 runs 1 and 2, 2 diagnostic visits); the other 5 calls returned (TC-CHK-012, TC-CHK-025 and TC-CHK-027 in run 1, TC-CHK-008 in runs 2 and 3) |
| When the diagnostic waited for a quiet network before the typing | 1 visit: the 2 lookups were sent and `fillBilling` returned 0.8 seconds later |
| Suggested change (not applied, not run `[verify]`) | In `fillBilling`: give the wait for the lookup answer a limit of its own (for example 5 seconds) and type again when it ends without an answer, or wait for the answers of `GET /users/me` before the typing |

## 5. Data the runs left in the shared demo

| Data | Count | Note |
| ----- | ----- | ----- |
| Orders | 3 orders | TC-CHK-025 in run 1 (project account, INV-2026000013), TC-CHK-027 in run 1 (throwaway customer, INV-2026000014), TC-ACC-012 in run 2 (throwaway customer; in run 1 the test stopped before the order). Orders cannot be deleted; they stay until the scheduled reset of the demo database |
| Users with an order | 2 users | The throwaway customers of TC-CHK-027 and TC-ACC-012: a user with an order answers 409 to the delete. Check after the runs with `GET /users`: 2 users with the test marker created at 16:14:50 and 16:15:53 UTC |
| Users without an order | 1 user (probable) | A user with the test marker created at 16:06:45.340 UTC, 0.118 seconds after the start of TC-ACC-008 in run 1, whose teardown exceeded the timeout. It was not deleted afterwards: its owner is shown by the time only and another session ran the main suite at the same time (rule "own data only"). 2 more users with the test marker (16:06:41 and 16:09:54 UTC) were created before the start of any user-creating test of these runs: not from this proof |
| Anonymous carts | 15 carts | Run 1: 9 (TC-CART-001, TC-CART-003, TC-CART-004, TC-CART-008, TC-CHK-001, TC-CHK-003, TC-CHK-008, TC-CHK-012, TC-CHK-023); run 2: 2 (TC-CHK-008, TC-CHK-023); run 3: 1 (TC-CHK-008); diagnostic: 3. The real UI tests do not delete their carts either; a cart has no owner |
| Failed logins | 1 attempt | TC-AUTH-057, with an email that does not exist. No wrong password was sent to the login of an existing account (TC-ACC-008 sent 1 wrong current password to the change-password form of its own throwaway customer, as the real test does), and the forgot-password form was never submitted with an email |
| Project account | No change of the account data | 1 order more (first row). The `setup` project ran 5 times (3 runs and 2 diagnostic starts): each time 1 login with the right credentials, and `.auth/user.json` was written again |

## 6. Open questions

| No. | Question | Where |
| ----- | ----- | ----- |
| 1 | TC-CHK-023 is not proven: run its copy with the wrong message once more when `fillBilling` returns `[verify]` | Section 4 |
| 2 | Does the suggested assertion for TC-CHK-008 make the copy with `toBeEnabled()` fail? Not run `[verify]` | Section 3 |
| 3 | Does the real TC-CHK-008 fail on the working app when the second lookup answer arrives before the first check? Reasoned from the timeline, not seen `[verify]` | Section 3 |
| 4 | Does the suggested change of `fillBilling` remove the timeout? Not run `[verify]` | Section 4 |

## 7. Corrections after v1.0 and the new proof

| Item | Value |
| ----- | ----- |
| Date and time (UTC) | 2026-12-26, 16:27 to 16:28 |
| Correction 1, `src/pages/checkout.page.js` `fillBilling` | The method counts the lookup requests the app sends and waits until every one is answered, for at most 5 seconds; when the app emptied the typed fields (the profile arrived late) it types again, at most 3 times. It no longer waits without a limit |
| Correction 2, `tests/ui/checkout.ui.spec.js` TC-CHK-008 | After State is emptied the test checks that the button is disabled, that State is still empty, and again that the button is disabled. A late lookup answer that refills State now fails the test instead of letting it end with a filled form |
| New proof, same method (copy in `proof/ui/`, 1 value changed, folder deleted afterwards) | TC-CHK-008: last `toBeDisabled()` → `toBeEnabled()`: **Failed** at the changed line ("Expected: enabled; Received: disabled"). TC-CHK-023: "Payment was successful" → "Payment was not successful": **Failed** at the changed line |
| Real tests after the corrections | TC-CHK-008, TC-CHK-012, TC-CHK-023 on Chromium: passed |
| Open questions 1 and 2 of section 6 | Answered by this section. Question 3 stays open `[verify]` |
