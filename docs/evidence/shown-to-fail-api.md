# Toolshop — API tests shown to fail with a wrong expected value v1.0

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | 49 API tests run once as mutated copies; 49 failed, 0 still passed | CLAUDE.md section 7, rule "A new test must be shown to fail when the expected value is wrong before it is trusted" |

## 1. Method

1. Each file of `tests/api/` was copied to a temporary folder `proof/api/`; in the copy, ONE expected value of each test was made wrong (status, message, count, property name). Requests, test data and setup were not changed, and the real test files were not edited.
2. For the 4 tests marked with `knownDefect(...)` the proof is different: the `knownDefect` call was removed in the copy and the assertions were kept, so the test must fail on the known defect itself.
3. The copies were run once against the normal version of the live API with a separate Playwright config (project `proof-api`, no `setup` project, 2 workers, 0 retries, trace off); the result was read from the JSON report and the folder `proof/` was deleted afterwards.

| Item | Value |
| ----- | ----- |
| Date and time of the run (UTC) | 2026-12-26, 15:41:46 to 15:43:25 UTC (99 seconds) |
| Tool | Playwright Test 1.66.1, JSON reporter |
| Tests | 49 tests in 6 files (account.api.spec.js 5, admin.api.spec.js 9, auth.api.spec.js 20, cart.api.spec.js 4, catalog.api.spec.js 8, checkout.api.spec.js 3) |
| Result | 49 of 49 failed with the wrong value; 0 still passed |
| Check of the failure place | For each of the 49 tests the failure location in the JSON report is the line of the changed assertion (for a `knownDefect` test: the assertion after the removed call). No test failed for another reason (network, setup, timeout) |
| Secrets | Emails are replaced by `[email]` in the error lines; no password or token is in this file |

## 2. Result per test

"Error line" is the first line of the failure message followed by its expected and received lines, cut at 120 characters.

| Test case ID | Requirement | File | What was changed in the copy | Result with the wrong value | Error line |
| ----- | ----- | ----- | ----- | ----- | ----- |
| TC-ACC-014 | API-15 | `account.api.spec.js` | expected email: "wrong-" + own email | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: "wrong-[email]"; Received: "[email]"` |
| TC-ACC-029 | API-16 | `account.api.spec.js` | expected list after the delete: [] → 1 item | Failed | `Error: expect(received).toEqual(expected) // deep equality; - Array [; - "01masg7zw9rn85z7e9hrytwgj9",; - ]; + Array []` |
| TC-ACC-032 | API-14, NFR-06 | `account.api.spec.js` | status for customer B 404 → 200 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 200; Received: 404` |
| TC-ACC-033 | API-14 | `account.api.spec.js` | status 401 → 200 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 200; Received: 401` |
| TC-ACC-036 | API-15, NFR-06 | `account.api.spec.js` | status of the read by customer B 404 → 200 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 200; Received: 404` |
| TC-ADM-023 | API-05, API-18 | `admin.api.spec.js` | status 403 → 401 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 401; Received: 403` |
| TC-ADM-024 | API-05 | `admin.api.spec.js` | body message "Forbidden" → "Unauthorized" | Failed | `Error: expect(received).toEqual(expected) // deep equality; - "message": "Unauthorized",; + "message": "Forbidden",` |
| TC-ADM-025 | API-20 | `admin.api.spec.js` | status 401 → 403 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 403; Received: 401` |
| TC-ADM-026 | API-20 | `admin.api.spec.js` | status 403 → 401 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 401; Received: 403` |
| TC-ADM-027 | API-20 | `admin.api.spec.js` | status of the delete 204 → 200 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 200; Received: 204` |
| TC-ADM-029 | API-22 | `admin.api.spec.js` | knownDefect(D44) call removed, assertions unchanged (status 401) | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 401; Received: 201` |
| TC-ADM-042 | API-22 | `admin.api.spec.js` | expected brand name: name sent + " wrong" | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: "Qa1798299727579474271 Brand wrong"; Received: …` |
| TC-ADM-043 | API-22, NFR-06 | `admin.api.spec.js` | knownDefect(D40) call removed, assertions unchanged (status 403) | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 403; Received: 200` |
| TC-ADM-045 | API-22 | `admin.api.spec.js` | message "The selected status is invalid." → "The selected state is invalid." | Failed | `Error: expect(received).toContain(expected) // indexOf; Expected substring: "The selected state is invalid."; Received …` |
| TC-AUTH-001 | API-03, NFR-04 | `auth.api.spec.js` | expected first_name: value sent + "X" | Failed | `Error: expect(received).toMatchObject(expected); - "first_name": "QaX",; + "first_name": "Qa",` |
| TC-AUTH-003 | FR-AUTH-06 | `auth.api.spec.js` | status 409 → 422 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 422; Received: 409` |
| TC-AUTH-005 | API-03 | `auth.api.spec.js` | message "… greater than 40 characters." → "… 41 characters." | Failed | `Error: expect(received).toContain(expected) // indexOf; Expected substring: "The first name field must not be greater t…` |
| TC-AUTH-006 | FR-AUTH-03 | `auth.api.spec.js` | message "… at least 8 characters." → "… at least 9 characters." | Failed | `Error: expect(received).toContain(expected) // indexOf; Expected substring: "The password field must be at least 9 char…` |
| TC-AUTH-019 | FR-AUTH-07 | `auth.api.spec.js` | knownDefect(D2) call removed, assertions unchanged (status 422) | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 422; Received: 201` |
| TC-AUTH-028 | API-01, NFR-05 | `auth.api.spec.js` | expires_in 300 → 301 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 301; Received: 300` |
| TC-AUTH-029 | API-02 | `auth.api.spec.js` | body error "Unauthorized" → "Unauthorised" | Failed | `Error: expect(received).toEqual(expected) // deep equality; - "error": "Unauthorised",; + "error": "Unauthorized",` |
| TC-AUTH-030 | API-02 | `auth.api.spec.js` | status 401 → 200 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 200; Received: 401` |
| TC-AUTH-031 | API-02 | `auth.api.spec.js` | body error "Invalid login request" → "Invalid login" | Failed | `Error: expect(received).toEqual(expected) // deep equality; - "error": "Invalid login",; + "error": "Invalid login requ…` |
| TC-AUTH-033 | API-04 | `auth.api.spec.js` | status 401 → 403 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 403; Received: 401` |
| TC-AUTH-034 | API-04 | `auth.api.spec.js` | body message "Unauthorized" → "Forbidden" | Failed | `Error: expect(received).toEqual(expected) // deep equality; - "message": "Forbidden",; + "message": "Unauthorized",` |
| TC-AUTH-035 | API-04 | `auth.api.spec.js` | status 401 → 403 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 403; Received: 401` |
| TC-AUTH-036 | API-04 | `auth.api.spec.js` | body message "Unauthorized" → "Forbidden" | Failed | `Error: expect(received).toEqual(expected) // deep equality; - "message": "Forbidden",; + "message": "Unauthorized",` |
| TC-AUTH-037 | API-04 | `auth.api.spec.js` | status 401 → 403 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 403; Received: 401` |
| TC-AUTH-038 | API-04 | `auth.api.spec.js` | body message "Unauthorized" → "Forbidden" | Failed | `Error: expect(received).toEqual(expected) // deep equality; - "message": "Forbidden",; + "message": "Unauthorized",` |
| TC-AUTH-039 | API-04 | `auth.api.spec.js` | status 401 → 403 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 403; Received: 401` |
| TC-AUTH-040 | API-04 | `auth.api.spec.js` | body message "Unauthorized" → "Forbidden" | Failed | `Error: expect(received).toEqual(expected) // deep equality; - "message": "Forbidden",; + "message": "Unauthorized",` |
| TC-AUTH-041 | API-04 | `auth.api.spec.js` | status 401 → 403 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 403; Received: 401` |
| TC-AUTH-042 | API-04 | `auth.api.spec.js` | body message "Unauthorized" → "Forbidden" | Failed | `Error: expect(received).toEqual(expected) // deep equality; - "message": "Forbidden",; + "message": "Unauthorized",` |
| TC-AUTH-043 | API-07, NFR-05 | `auth.api.spec.js` | status after logout 401 → 200 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 200; Received: 401` |
| TC-CART-012 | API-11 | `cart.api.spec.js` | expected quantity in the cart 2 → 3 | Failed | `Error: expect(received).toMatchObject(expected); - "quantity": 3,; + "quantity": 2,` |
| TC-CART-016 | API-12 | `cart.api.spec.js` | message "… at least 1." → "… at least 2." | Failed | `Error: expect(received).toContain(expected) // indexOf; Expected substring: "The quantity field must be at least 2."; R…` |
| TC-CART-020 | API-12 | `cart.api.spec.js` | message "… greater than 99." → "… greater than 98." | Failed | `Error: expect(received).toContain(expected) // indexOf; Expected substring: "The quantity field must not be greater tha…` |
| TC-CART-021 | API-12 | `cart.api.spec.js` | message "… must be an integer." → "… must be a integer." | Failed | `Error: expect(received).toContain(expected) // indexOf; Expected substring: "The quantity field must be a integer."; Re…` |
| TC-CAT-021 | API-08 | `catalog.api.spec.js` | per_page 9 → 10 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 10; Received: 9` |
| TC-CAT-022 | API-08 | `catalog.api.spec.js` | current_page 2 → 3 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 3; Received: 2` |
| TC-CAT-023 | API-08 | `catalog.api.spec.js` | expected data [] → 1 item | Failed | `Error: expect(received).toEqual(expected) // deep equality; - Array [; - Object {; - "id": "wrong",; - },; - ]; + Array…` |
| TC-CAT-024 | FR-CAT-03, API-09 | `catalog.api.spec.js` | expected search result: every product, not only the names with the term | Failed | `Error: products with the term in the name that the search did not return; - Array []; + Array [; + "Adjustable Wrench",…` |
| TC-CAT-027 | FR-CAT-03, API-09 | `catalog.api.spec.js` | knownDefect(D18) call removed, assertions unchanged (no missed name) | Failed | `Error: expect(received).toEqual(expected) // deep equality; - Array []; + Array [; + "Sledgehammer",; + ]` |
| TC-CAT-043 | API-18, API-10 | `catalog.api.spec.js` | message "Requested item not found" → "Requested product not found" | Failed | `Error: expect(received).toEqual(expected) // deep equality; - "message": "Requested product not found",; + "message": "…` |
| TC-CAT-044 | API-18 | `catalog.api.spec.js` | status 405 → 404 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 404; Received: 405` |
| TC-PROD-002 | API-10 | `catalog.api.spec.js` | toHaveProperty("brand") → toHaveProperty("brand_wrong") | Failed | `Error: expect(received).toHaveProperty(path); Expected path: "brand_wrong"; Received path: []; Received value: {"brand"…` |
| TC-CHK-031 | API-13, NFR-13 | `checkout.api.spec.js` | expected total and subtotal + 1 | Failed | `Error: expect(received).toBeLessThan(expected); Expected: < 0.005; Received: 1` |
| TC-CHK-032 | API-13 | `checkout.api.spec.js` | status 401 → 403 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 403; Received: 401` |
| TC-CHK-033 | API-13 | `checkout.api.spec.js` | status 422 → 201 | Failed | `Error: expect(received).toBe(expected) // Object.is equality; Expected: 201; Received: 422` |

## 3. Tests that still passed

None.

## 4. Data the run left in the shared demo

| Data | Count | Note |
| ----- | ----- | ----- |
| Orders of the project account | 6 orders | 1 from TC-CHK-031, 3 from the `beforeAll` of the "data isolation" block (3 tests), 2 from the `beforeAll` of the "order status" block (2 tests). Playwright starts a new worker after each failed test, so a `beforeAll` ran once per test of its block. Orders cannot be deleted; they stay until the scheduled reset of the demo database |
| Order status changed | 1 order | TC-ADM-043 without the `knownDefect` call: the token of customer B changed the status of 1 of the orders above (answer 200, expected 403; possible defect D40, the same request as in the real test) |
| Anonymous carts | 5 carts | TC-CART-012, TC-CART-016, TC-CART-020, TC-CART-021 and TC-CHK-032 delete their cart on the last line, after the assertion that failed. A cart has no owner and its ID is not in the report, so it could not be removed |
| Brands | 0 brands | The copy of TC-ADM-042 failed before its own delete line; its 1 brand was found by its exact unique name and deleted with the admin token after the run (answer 204) |
| Users | 0 users | Every throwaway customer is removed by the `customers` fixture, also after a failed test. Check after the run with `GET /users`: 3 users with the test marker and a creation time inside the run window still existed, all 3 created at a moment when no user-creating test of this run was running (another run of the main suite was active at the same time) |
