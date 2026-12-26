# Acceptance scenarios

| Item | Value |
| ----- | ----- |
| Version | 1.1 |
| Date | 2026-12-26 |
| Based on | `docs/01-srs.md` v1.4 |
| Status | Drafted by the AI from the acceptance criteria of the SRS. **To be read and confirmed by me** |

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First version: 10 feature files | Task B2, `docs/prompts/12-acceptance.md` |
| 1.1 | 2026-12-26 | 2 scenarios added (the default price range on the home page; an order or a message cannot be changed without a token) and 15 Examples rows (search terms in upper case and in no name; category and product writes with no token; changes with a customer token); 1 scenario renamed to "A customer cannot create or change a catalog record" | Review round PLAN-R1, findings 4, 5 and 9; task B3 |

## 1. Files

"Cases" counts a plain scenario as 1 and a Scenario Outline as 1 per row of its Examples tables.

| File | Area | Scenarios | Cases |
| ----- | ----- | ----- | ----- |
| `account.feature` | My account (FR-ACC) | 17 | 26 |
| `admin.feature` | Administration (FR-ADM) | 21 | 26 |
| `api.feature` | REST API (API-01 to API-22) | 68 | 138 |
| `auth.feature` | Registration and login (FR-AUTH) | 27 | 47 |
| `cart.feature` | Cart (FR-CART) | 11 | 12 |
| `catalog.feature` | Product catalog (FR-CAT) | 23 | 35 |
| `checkout.feature` | Checkout (FR-CHK) | 17 | 28 |
| `contact.feature` | Contact (FR-CON) | 8 | 9 |
| `non-functional.feature` | Non-functional requirements (NFR-01 to NFR-15) | 18 | 36 |
| `product.feature` | Product details (FR-PROD) | 8 | 14 |
| **Total** | | **218** | **371** |

## 2. How to read a scenario

| Tag | Meaning |
| ----- | ----- |
| `@FR-AUTH-01`, `@API-13`, `@NFR-06` | The SRS requirement the scenario belongs to. The first ID is the main one; a second ID means the scenario is also the measure of that requirement |
| `@P1`, `@P2`, `@P3` | The priority of the main requirement in the SRS. NFR scenarios have none, because the SRS gives the NFRs no priority |
| `@ui`, `@api` | The level at which the behaviour is observed |
| `@negative`, `@boundary` | The scenario refuses an input, or sits on a limit |
| `@manual` | Checked by hand once (P3 requirements, NFR-11, NFR-15), QA strategy section 3.3 |
| `@slow`, `@timing`, `@a11y`, `@smoke` | The group the automated test runs in |
| `@D22` | The normal version is known to differ: possible defect D22 of SRS 7.1. The scenario still states what the SRS requires |

Rules followed: one behaviour per scenario and exactly 1 `When` step; `Given` sets state through data; `Then` is exact (message text, URL, status code, count); no selector, no wait, no password.

## 3. Check by script

`node docs/evidence/tools/feature-check.js` checks every scenario: an SRS ID that exists, the priority of the SRS, a level tag, the step order Given, When, Then, exactly 1 `When`, every Examples column used, every `@D` tag a possible defect, and that each P1 and P2 requirement has a scenario. Output of 2026-12-26:

```
Feature files: 10; scenarios: 218 (57 outlines); cases with the Examples rows counted: 371
P1: 42 of 42 requirements have a scenario
P2: 50 of 50 requirements have a scenario
P3: 16 of 16 requirements have a scenario
NFR: 15 of 15 requirements have a scenario
Requirements with no scenario: none
Scenarios tagged @negative: 85; @boundary: 22; @manual: 19
Possible defects with a tagged scenario: 34 of 34; without: none
All checks passed.
```

## 4. Scenarios per requirement

| SRS ID | Priority | Scenarios | Cases | Negative | Boundary |
| ----- | ----- | ----- | ----- | ----- | ----- |
| FR-AUTH-01 | P1 | 1 | 1 | no | no |
| FR-AUTH-02 | P1 | 1 | 1 | yes | no |
| FR-AUTH-03 | P1 | 2 | 7 | yes | yes |
| FR-AUTH-04 | P2 | 1 | 1 | yes | no |
| FR-AUTH-05 | P2 | 3 | 7 | yes | yes |
| FR-AUTH-06 | P1 | 1 | 1 | yes | no |
| FR-AUTH-07 | P2 | 2 | 5 | yes | no |
| FR-AUTH-08 | P1 | 1 | 1 | no | no |
| FR-AUTH-09 | P1 | 1 | 2 | yes | no |
| FR-AUTH-10 | P2 | 1 | 3 | yes | no |
| FR-AUTH-11 | P2 | 3 | 3 | yes | no |
| FR-AUTH-12 | P1 | 1 | 1 | no | no |
| FR-AUTH-13 | P1 | 3 | 3 | yes | no |
| FR-AUTH-14 | P1 | 1 | 6 | yes | no |
| FR-AUTH-15 | P2 | 1 | 1 | no | no |
| FR-AUTH-16 | P2 | 1 | 1 | yes | no |
| FR-AUTH-17 | P2 | 2 | 2 | yes | no |
| FR-AUTH-18 | P3 | 1 | 1 | no | no |
| FR-CAT-01 | P1 | 1 | 1 | no | no |
| FR-CAT-02 | P1 | 2 | 3 | no | yes |
| FR-CAT-03 | P1 | 2 | 10 | no | no |
| FR-CAT-04 | P2 | 1 | 1 | yes | no |
| FR-CAT-05 | P2 | 1 | 1 | no | no |
| FR-CAT-06 | P2 | 1 | 2 | no | no |
| FR-CAT-07 | P2 | 1 | 2 | no | no |
| FR-CAT-08 | P1 | 3 | 3 | no | no |
| FR-CAT-09 | P2 | 2 | 2 | no | no |
| FR-CAT-10 | P2 | 3 | 3 | no | yes |
| FR-CAT-11 | P3 | 1 | 1 | no | no |
| FR-CAT-12 | P2 | 1 | 1 | no | no |
| FR-CAT-13 | P3 | 1 | 1 | no | no |
| FR-CAT-14 | P2 | 1 | 1 | no | no |
| FR-CAT-15 | P3 | 1 | 2 | no | no |
| FR-CAT-16 | P3 | 1 | 1 | no | no |
| FR-PROD-01 | P1 | 1 | 1 | no | no |
| FR-PROD-02 | P2 | 2 | 8 | yes | yes |
| FR-PROD-03 | P3 | 1 | 1 | no | no |
| FR-PROD-04 | P1 | 1 | 1 | yes | no |
| FR-PROD-05 | P2 | 1 | 1 | no | no |
| FR-PROD-06 | P2 | 1 | 1 | yes | no |
| FR-PROD-07 | P3 | 1 | 1 | yes | no |
| FR-CART-01 | P1 | 2 | 2 | no | no |
| FR-CART-02 | P2 | 1 | 1 | no | no |
| FR-CART-03 | P1 | 1 | 1 | no | no |
| FR-CART-04 | P1 | 1 | 1 | no | no |
| FR-CART-05 | P2 | 2 | 3 | yes | yes |
| FR-CART-06 | P1 | 1 | 1 | no | no |
| FR-CART-07 | P2 | 2 | 2 | no | no |
| FR-CART-08 | P3 | 1 | 1 | no | no |
| FR-CHK-01 | P1 | 2 | 2 | no | no |
| FR-CHK-02 | P1 | 1 | 1 | no | no |
| FR-CHK-03 | P1 | 2 | 6 | yes | no |
| FR-CHK-04 | P2 | 2 | 2 | no | no |
| FR-CHK-05 | P1 | 1 | 1 | no | no |
| FR-CHK-06 | P2 | 2 | 6 | yes | no |
| FR-CHK-07 | P2 | 1 | 4 | yes | no |
| FR-CHK-08 | P1 | 2 | 2 | yes | no |
| FR-CHK-09 | P1 | 2 | 2 | yes | no |
| FR-CHK-10 | P1 | 1 | 1 | no | no |
| FR-CHK-11 | P2 | 1 | 1 | no | no |
| FR-ACC-01 | P2 | 2 | 5 | no | no |
| FR-ACC-02 | P2 | 1 | 1 | no | no |
| FR-ACC-03 | P2 | 4 | 9 | yes | yes |
| FR-ACC-04 | P1 | 2 | 2 | yes | no |
| FR-ACC-05 | P2 | 2 | 3 | yes | no |
| FR-ACC-06 | P2 | 2 | 2 | no | no |
| FR-ACC-07 | P1 | 1 | 1 | no | no |
| FR-ACC-08 | P2 | 1 | 1 | no | no |
| FR-ACC-09 | P3 | 1 | 1 | no | no |
| FR-ACC-10 | P3 | 1 | 1 | no | no |
| FR-CON-01 | P2 | 1 | 1 | no | no |
| FR-CON-02 | P2 | 1 | 1 | yes | no |
| FR-CON-03 | P2 | 3 | 4 | yes | yes |
| FR-CON-04 | P3 | 1 | 1 | no | no |
| FR-CON-05 | P2 | 1 | 1 | no | no |
| FR-CON-06 | P3 | 1 | 1 | yes | no |
| FR-ADM-01 | P1 | 3 | 8 | yes | no |
| FR-ADM-02 | P2 | 1 | 1 | no | no |
| FR-ADM-03 | P2 | 5 | 5 | yes | no |
| FR-ADM-04 | P2 | 1 | 1 | no | no |
| FR-ADM-05 | P2 | 3 | 3 | yes | no |
| FR-ADM-06 | P2 | 2 | 2 | no | no |
| FR-ADM-07 | P3 | 1 | 1 | no | no |
| FR-ADM-08 | P3 | 1 | 1 | no | no |
| FR-ADM-09 | P3 | 1 | 1 | no | no |
| FR-ADM-10 | P2 | 3 | 3 | yes | no |
| API-01 | P1 | 1 | 1 | no | no |
| API-02 | P1 | 1 | 3 | yes | no |
| API-03 | P1 | 3 | 4 | yes | yes |
| API-04 | P1 | 1 | 7 | yes | no |
| API-05 | P1 | 1 | 2 | yes | no |
| API-06 | P2 | 4 | 6 | yes | yes |
| API-07 | P1 | 1 | 1 | no | no |
| API-08 | P1 | 3 | 3 | no | yes |
| API-09 | P2 | 4 | 8 | yes | no |
| API-10 | P1 | 2 | 2 | yes | no |
| API-11 | P1 | 3 | 3 | no | no |
| API-12 | P2 | 4 | 12 | yes | yes |
| API-13 | P1 | 8 | 16 | yes | no |
| API-14 | P1 | 4 | 5 | yes | no |
| API-15 | P1 | 4 | 7 | yes | no |
| API-16 | P2 | 3 | 5 | yes | no |
| API-17 | P2 | 7 | 10 | yes | yes |
| API-18 | P2 | 1 | 4 | yes | no |
| API-19 | P2 | 3 | 10 | yes | no |
| API-20 | P2 | 2 | 4 | yes | no |
| API-21 | P3 | 1 | 1 | no | no |
| API-22 | P1 | 7 | 24 | yes | yes |
| NFR-01 | NFR | 1 | 1 | no | no |
| NFR-02 | NFR | 1 | 1 | no | no |
| NFR-03 | NFR | 3 | 3 | yes | no |
| NFR-04 | NFR | 3 | 8 | yes | no |
| NFR-05 | NFR | 2 | 3 | no | yes |
| NFR-06 | NFR | 7 | 13 | yes | no |
| NFR-07 | NFR | 2 | 2 | no | no |
| NFR-08 | NFR | 1 | 5 | no | no |
| NFR-09 | NFR | 1 | 5 | no | no |
| NFR-10 | NFR | 1 | 2 | no | no |
| NFR-11 | NFR | 2 | 2 | no | no |
| NFR-12 | NFR | 1 | 1 | no | no |
| NFR-13 | NFR | 3 | 3 | no | no |
| NFR-14 | NFR | 1 | 5 | no | no |
| NFR-15 | NFR | 1 | 1 | no | no |

## 5. What has no negative or boundary scenario, and why

85 scenarios are negative and 22 sit on a boundary. 40 P1 and P2 requirements have a positive scenario only. A negative scenario was not invented for them (`CLAUDE.md`, section 4): their criteria in the SRS state positive behaviour only, and for most of them the refusal is a requirement of its own.

| Requirements with a positive scenario only | Where the guard is |
| ----- | ----- |
| FR-AUTH-01, FR-AUTH-08, FR-AUTH-15 | FR-AUTH-02 to FR-AUTH-07 (registration), FR-AUTH-09, FR-AUTH-10 (login) |
| FR-AUTH-12, API-07 | The scenario itself checks that the old token gets 401 |
| FR-CAT-01, FR-CAT-05 to FR-CAT-09, FR-CAT-12, FR-CAT-14 | FR-CAT-04 (no match); the list is read-only, so the SRS states no refusal |
| FR-CAT-03 | Its completeness cases are tagged `@D18`; "no match" is FR-CAT-04 |
| FR-PROD-01, FR-PROD-05 | FR-PROD-04 (out of stock), FR-PROD-06 (guest), FR-PROD-07 (unknown ID) |
| FR-CART-01 to FR-CART-04, FR-CART-06, FR-CART-07 | FR-CART-05 and API-12 (quantity limits) |
| FR-CHK-01, FR-CHK-02, FR-CHK-04, FR-CHK-05, FR-CHK-10, FR-CHK-11 | FR-CHK-03, FR-CHK-06 to FR-CHK-09, API-13 |
| FR-ACC-01, FR-ACC-02, FR-ACC-06 to FR-ACC-08 | FR-AUTH-14 (guest redirect), API-14 to API-16 (other customers) |
| FR-CON-01, FR-CON-05 | FR-CON-02, FR-CON-03, API-17 |
| FR-ADM-02, FR-ADM-04, FR-ADM-06 | FR-ADM-01 (who may open the pages) |
| API-01, API-11 | API-02 (invalid login), API-12 (invalid cart input) |

## 6. Behaviour with no scenario

No scenario was written for a statement the SRS still marks `[verify]`, because its expected result is not known:

| SRS ID | Statement without a scenario |
| ----- | ----- |
| FR-ADM-04 | Adding a product with name, description, stock, price, brand, category and image |
| FR-ADM-07 | Opening a message and replying as an admin |
| FR-ADM-09 | Adding, renaming and deleting a category through the admin UI |
| FR-ADM-10 | Saving a valid user through the Add User form |
| FR-CON-06 | A file with an extension other than `.txt`; sending an empty `.txt` file |
| FR-ACC-09 | The time until the PDF is ready |
| API-03 | The length limits other than the first name (SRS Q45) |
| API-20 | Deleting a product; deleting a brand or category that is still used (out of scope, QA strategy 2.2) |
| API-22 | Creating a product with no token (out of scope, QA strategy 2.2) |

No behaviour was found that a scenario needed and the SRS does not state.
