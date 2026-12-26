# Toolshop — Test design: the models behind the test cases

| Item | Value |
| ----- | ----- |
| Version | 1.1 |
| Date | 2026-12-26 |
| Belongs to | `docs/10-test-cases.csv` (358 test cases) |
| Based on | `docs/01-srs.md` v1.4, `docs/07-qa-strategy.md` v2.1 (section 4.1), `docs/09-acceptance/` |
| Status | Draft by the AI. Not yet reviewed (round TC-R1), not yet confirmed by me |

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First version | Task B3, `docs/prompts/13-test-cases.md` |
| 1.1 | 2026-12-26 | After review TC-R1 (15 findings): 8 cases added (TC-ADM-053 to TC-ADM-056, TC-CHK-061 to TC-CHK-063, TC-CON-024); TC-CON-016 and TC-ACC-039 withdrawn as duplicates (the IDs are not used again); tables 4.1, 4.2 and 4.6, the boundary rows and the lock-out model corrected | Task B4, `docs/reviews/TC-R1-raw.md`, `docs/00-ai-review-log.md` |

## 1. How to read the CSV

| Column | Content |
| ----- | ----- |
| ID | `TC-<AREA>-nnn`. The area is that of the screen or endpoint the case exercises; API and NFR requirements have no area of their own |
| SRS ID | The requirements whose criteria the case asserts; the first one is the main one |
| Priority | The highest priority among those requirements; `NFR` when the case has only NFR IDs |
| Type | Positive, Negative or Boundary |
| Technique | EP (equivalence partitioning), BVA (boundary value analysis), DT (decision table), ST (state transition), Scenario (a use-case path) |
| Level | UI or API |
| Automated | `No` until the test exists (task B6), then the spec file; `Manual` for the 18 manual checks |
| Scenario | The acceptance scenario the case comes from, as `<file>.feature: <name>`; several are separated by ` \| ` |
| Known defect | The D-number of SRS 7.1 when the normal version is known to fail the case. The expected result still states what the SRS requires |
| Data left | What the case leaves in the shared demo that cannot be deleted: orders, messages, users; `Shared order` or `Shared message` when it uses the record made once for its test file |
| Shown to fail | Filled in task B6: how the test was shown to fail with a wrong expected value |
| Result | Filled in task B8 |

1 test case is 1 automated test with its own title. Counts on 2026-12-26 (`node docs/evidence/tools/trace-check.js`): 358 cases; P1 157, P2 165, P3 16, NFR 20; Positive 139, Negative 167, Boundary 52; EP 140, BVA 56, DT 79, ST 18, Scenario 65; API 198, UI 160; 340 to automate, 18 manual; 60 known-defect cases covering 34 of 34 possible defects.

## 2. Equivalence partitioning

1 case per partition. A partition is a set of inputs the requirement treats in the same way.

| Input | SRS ID | Partitions | Cases |
| ----- | ----- | ----- | ----- |
| Search term, by its position in a product name | FR-CAT-03 | A whole word; the start of a word; the end of a longer word; the inside of a word; letters in no name. The 4 partitions with a match also in upper case. The expected list is computed from all products read through `GET /products` | API: TC-CAT-024 to TC-CAT-028, TC-CAT-038 to TC-CAT-041 (end and inside: D18). UI: TC-CAT-005, TC-CAT-006 |
| Email at registration | FR-AUTH-07, FR-AUTH-06, API-03 | Valid; no "@"; "@@"; a space; no domain; already registered | TC-AUTH-001 (valid), TC-AUTH-019 to TC-AUTH-022 (D2), TC-AUTH-003 (duplicate), TC-AUTH-027 (UI) |
| Password content | FR-AUTH-03 | All 4 kinds of character; 1 kind missing (4 partitions) | TC-AUTH-008 to TC-AUTH-011 |
| Login credentials | API-02 | Wrong password; unknown email; empty body | TC-AUTH-029 to TC-AUTH-031 |
| Payment method | API-19 | Each of the 5 listed methods; 1 method outside the list | TC-CHK-047 to TC-CHK-051, TC-CHK-055 (D38) |
| Monthly installments | API-19 | In the list 3, 6, 9, 12; between two listed values (7) | TC-CHK-050, TC-CHK-058 (D38) |
| Order body | API-13 | Complete; 1 required key missing (6 keys); postal code or state missing (D34); payment method outside the list; address not from the lookup | TC-CHK-032 to TC-CHK-042 |
| Cart request | API-12 | Known cart and product; unknown cart; unknown product; quantity that is not a whole number; a product that is out of stock | TC-CART-017, TC-CART-021 to TC-CART-025, TC-CART-027 (out of stock: D31) |
| Order status | API-22, FR-ADM-05 | 1 of the 5 listed values; 1 value outside the list. The SRS has no transition rule between the values (Q51), so they are partitions, not states | TC-ADM-016, TC-ADM-045 |
| Caller | NFR-06 | No token; the owner; another customer; an admin | The decision tables of section 4 |

## 3. Boundary value analysis

For a limit the cases take the last value on each side. Where the app is known to move a limit, the value next to the real limit is added.

| Limit | SRS ID | Values | Cases |
| ----- | ----- | ----- | ----- |
| Quantity in a cart, 1 to 99 items | API-12 | 0, 1, 99, 100; 99 then 1 more of the same product | TC-CART-016, TC-CART-018 to TC-CART-020, TC-CART-026 (99 then 1 more: the stored quantity passes 99, D30) |
| Quantity on the product page and in the cart page | FR-PROD-02, FR-CART-05 | Buttons at 1 and 99; typed 0 and 100 | TC-PROD-003 to TC-PROD-008, TC-CART-005, TC-CART-006 |
| Age, 18 to 75 years | FR-AUTH-05 | 18 years minus 1 day; exactly 18 years; 18 years plus 1 day (where the app starts to accept, D22); exactly 75 years; 75 years plus 1 day | TC-AUTH-013 to TC-AUTH-017 (exactly 18 years: D22; 75 years plus 1 day: D21) |
| Password length, at least 8 characters | FR-AUTH-03, FR-ACC-05 | 7 and 8 characters | TC-AUTH-006, TC-AUTH-007, TC-AUTH-025 (UI; the message names 6 characters, D1), TC-ACC-027 |
| First name at registration, at most 40 characters | API-03 | 40 and 41 | TC-AUTH-004, TC-AUTH-005 |
| Profile fields | FR-ACC-03 | First name 40, 41; last name 20, 21; phone 24, 25 characters | TC-ACC-016 to TC-ACC-021 |
| Contact message, 50 to 250 characters; subject at most 120 | FR-CON-03, API-17 | 49, 50, 250, 251; subject 120, 121 | UI: TC-CON-003, TC-CON-004 (251 characters: D46). API: TC-CON-007, TC-CON-008, TC-CON-011 to TC-CON-013 (49 characters: D3) |
| Order status message, 5 to 50 characters | API-22 | 4, 5, 50, 51 | TC-ADM-046 to TC-ADM-049 |
| Price range, both limits inclusive | FR-CAT-10 | min = max = a real price | TC-CAT-035 |
| Pages of the product list | API-08, FR-CAT-02 | Page 2; the last page; the page after the last | TC-CAT-022, TC-CAT-023, TC-CAT-003, TC-CAT-004 |
| Token age, 300 seconds | API-06 | 290 seconds (200) and 310 seconds (401) | TC-AUTH-047 |
| Monthly installments | API-19 | 0, 1, 2 (below the lowest listed value 3), 12 (the highest listed value), 13 (above it) | TC-CHK-056, TC-CHK-057, TC-CHK-062, TC-CHK-063, TC-CHK-059 (D38) |
| Items in an order | API-13 | A cart with 0 items | TC-CHK-043 (D35) |

Not covered, because the SRS has no limit to test against: the lengths of the gift card number and code beyond the accepted format, and the registration field lengths other than the first name (SRS Q45).

## 4. Decision tables

1 case per rule (row).

### 4.1 Writes on catalog records and on other customers' records (API-20, API-22)

Conditions: the caller and the action. Result: the status the SRS requires, and that the record is unchanged after a refusal.

| Rule | Caller | Action | Required | Seen live | Cases |
| ----- | ----- | ----- | ----- | ----- | ----- |
| 1 | No token | Create a brand, a category | 401 | 201 (D44) | TC-ADM-029, TC-ADM-030 |
| 2 | No token | Change a brand, a category: `PUT`, `PATCH` | 401 | `PUT` 200 (D44); `PATCH` not sent in task A7 | TC-ADM-031, TC-ADM-032, TC-ADM-053, TC-ADM-054 |
| 3 | No token | Change a product (unknown ID): `PUT`, `PATCH` | 401 | 404 or 422 (D44) | TC-ADM-033, TC-ADM-034 |
| 4 | Customer | Create a brand, a category | 403 | Not sent in task A7 | TC-ADM-036, TC-ADM-037 |
| 5 | Customer | Change a brand, a category, a product (unknown ID) | 403 | Not sent in task A7 | TC-ADM-038 to TC-ADM-041, TC-ADM-055, TC-ADM-056 |
| 6 | Admin | Create a brand | 2xx | 2xx | TC-ADM-042 |
| 7 | No token, customer, admin | Delete an own brand | 401, 403, 204 | As required (V61) | TC-ADM-025 to TC-ADM-027 |
| 8 | No token | Change the status of an order, of a message; reply to a message | 401 | 401 for the order (V52) | TC-ADM-044, TC-CON-020, TC-CON-021 |
| 9 | Another customer | Change the status of an order | 403 | 200 (D40) | TC-ADM-043 |
| 10 | Another customer | Change the status of a message; reply to it | 403 | 200, 201 (D43) | TC-CON-018, TC-CON-019 |

Creating a product is not sent with any caller but the admin's own test data: a product made by mistake would show in the shared catalog (strategy 2.2). The spec itself lists no token for these writes (D20); TC-ADM-035 checks the saved spec.

### 4.2 Reading another customer's records (API-14, API-15, API-16, API-17)

| Rule | Caller | Request | Required | Seen live | Cases |
| ----- | ----- | ----- | ----- | ----- | ----- |
| 1 | Customer B | Invoice of the owner by ID; own list | 404; 0 invoices of the owner | As required (V50) | TC-ACC-032 |
| 2 | No token | Invoice by ID | 401 | — | TC-ACC-033 |
| 3 | Customer B | PDF and PDF status of the owner's invoice whose PDF is "COMPLETED" | 403 or 404, no file | 200 with the file (D41) | TC-ACC-034, TC-ACC-035 |
| 4 | Customer B | `GET`, `PUT`, `PATCH`, `DELETE` on the user record of customer A (a throwaway victim) | 404, 403, 403, 403; record unchanged | As required (V49) | TC-ACC-036 |
| 5 | Customer B | Favourite of the owner: read, delete | 403 or 404; the favourite still exists | Read 200 (D42) | TC-ACC-037, TC-ACC-038 |
| 6 | Customer B, no token | Messages: own list, the owner's message | 0 messages; 401; no message data | As required (V54) | TC-CON-015 to TC-CON-017 |

### 4.3 Requests without a valid token (API-04)

5 endpoints × 2 kinds of missing token (no header, malformed token) = 10 rules, each 401 `{"message":"Unauthorized"}`: TC-AUTH-033 to TC-AUTH-042.

### 4.4 Pages that need a session or the admin role (FR-AUTH-14, FR-ADM-01)

| Rule | Visitor | Page | Required | Cases |
| ----- | ----- | ----- | ----- | ----- |
| 1 | Guest | 5 account pages, `/admin/dashboard` | The URL is `/auth/login` | TC-AUTH-063 to TC-AUTH-068 |
| 2 | Guest | 3 more admin pages | The URL is `/auth/login` | TC-ADM-001 to TC-ADM-003 |
| 3 | Customer | 3 admin pages | The URL is `/auth/login`; the customer is still signed in | TC-ADM-004 to TC-ADM-006 |
| 4 | Admin | The dashboard | The page is shown | TC-ADM-007 |

### 4.5 Payment check (API-19, FR-CHK-06)

| Rule | Method | Details | Required | Cases |
| ----- | ----- | ----- | ----- | ----- |
| 1 to 5 | Each of the 5 methods | Valid | 200 "Payment was successful" | TC-CHK-047 to TC-CHK-051 |
| 6 | Credit card | Card number not in the format | 422 under `payment_details.credit_card_number` | TC-CHK-052 |
| 7 | Credit card | Expiry in the past | 422 under `payment_details.expiration_date` | TC-CHK-053 |
| 8 | None (empty body) | — | 422 | TC-CHK-054 (D4) |
| 9 | Outside the list | — | 422 | TC-CHK-055 (D38) |
| UI | Each of the 5 methods | The fields the screen shows per method; the button state with empty card fields | — | TC-CHK-013 to TC-CHK-018 (empty card fields: D39) |

Left out against strategy 4.1 ("1 rule per method with each invalid field"): the invalid CVV and holder name through the API, and the invalid fields of bank transfer and gift card. Reason: API-19 is P2, for which strategy 3.3 asks for 1 positive and 1 negative or boundary case per rule group; the 4 invalid card inputs are covered on the screen (FR-CHK-07, TC-CHK-019 to TC-CHK-022).

### 4.6 Checkout step 2 (FR-CHK-01, FR-CHK-02)

| Rule | Signed in | Required | Case |
| ----- | ----- | ----- | ----- |
| 1 | No | The login form is shown at step 2 | TC-CHK-001 |
| 2 | Yes | The text for a signed-in customer is shown and "Proceed to checkout" leads to step 3 | TC-CHK-003 |

With 1 condition this table is 2 equivalence partitions; the 2 cases carry the technique EP in the CSV (TC-R1 finding 15).

## 5. State transitions

### 5.1 Failed-login counter (FR-AUTH-11)

```mermaid
stateDiagram-v2
    [*] --> c0
    c0 --> c1: wrong password
    c1 --> c2: wrong password
    c2 --> locked: wrong password (3rd)
    c1 --> c0: correct password
    c2 --> c0: correct password
    locked --> locked: correct or wrong password (423)
    locked --> c0: admin sets failed_login_attempts to 0
```

| Path | Cases |
| ----- | ----- |
| c0 → c1 → c2 → locked; locked stays locked on the correct and on a wrong password | TC-AUTH-048 |
| c0 → c1 → c2 → c0 by a correct password; the admin reads the counter as 0 | TC-AUTH-049 |
| locked (423 shown first) → c0 by an admin; the counter is read as 0 | TC-AUTH-050 |

The path c0 → c1 → c0 has no case of its own: TC-AUTH-049 passes c1 and takes the same reset event from c2, the state next to the limit.

Every path runs on a throwaway customer of the test (open decision O-2).

### 5.2 Token (API-06, API-07, FR-AUTH-12, FR-AUTH-17)

| From | Event | To | Cases |
| ----- | ----- | ----- | ----- |
| Valid | Refresh | The old token is refused (401), the new one is valid | TC-AUTH-044 |
| Valid | Logout (API, UI) | Refused (401) | TC-AUTH-043, TC-AUTH-062 |
| Valid | 300 seconds pass | Refused on use (401); accepted once more by a refresh | TC-AUTH-047 |
| Expired | The page is loaded | Refreshed without the login form | TC-AUTH-074 |
| Expired | "Confirm" at checkout | The order is placed after a refresh, or the customer is told to sign in | TC-AUTH-075 (D50) |
| Valid | The password is changed | The old password is refused, the new one logs in | TC-ACC-025 |

### 5.3 Cart and order (API-11, FR-CART-07, FR-CHK-08, FR-CHK-09, API-13, API-16)

| From | Event | To | Cases |
| ----- | ----- | ----- | ----- |
| No cart | Create, add an item | Filled | TC-CART-012 |
| Filled | Change the quantity | Filled with the new quantity | TC-CART-013 |
| Filled | Delete | No cart (404) | TC-CART-014 |
| Filled | Reload the page; log in | The same cart | TC-CART-009, TC-CART-010 |
| Payment checked | Another method is chosen | Not checked: a new check is needed | TC-CHK-024 (D39) |
| Ordered | "Confirm" a second time; the same cart sent a second time | Still 1 order | TC-CHK-026, TC-CHK-044 (D37) |
| No favourite | Add, list, delete | Listed after the add; not listed after the delete | TC-ACC-029 |

## 6. Where the cases leave a value of strategy 4.1 out

| Strategy 4.1 | In the cases | Reason |
| ----- | ----- | ----- |
| Search: 5 positions, each in lower and upper case (10 values) | 9 values | "Letters in no name" has no upper-case form that is another partition |
| Payment check: 1 rule per method with each invalid field | 2 invalid fields of 1 method through the API | Section 4.5 |

## 7. Checks of the CSV

`node docs/evidence/tools/trace-check.js` fails (exit code 1) when: an ID is malformed or used twice; an SRS ID is not in the SRS; the priority is not the SRS's; a type, technique or level is outside its list; a field is empty; an expected result has a banned word; the test data is not concrete; a scenario does not exist or carries none of the case's SRS IDs; a known defect is not a possible defect of SRS 7.1 or its scenario lacks the tag; "Manual" is used outside P3, NFR-11 and NFR-15; two cases have the same level, steps, data and expected result; a requirement, a possible defect or a technique has no case; "Data left" is not in its format. It also reports the scenarios that no case names (0).
