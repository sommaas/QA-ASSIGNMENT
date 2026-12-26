# Toolshop — Compliance review of the design v1.0

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First version: every P1 requirement checked against the design, design parts no requirement asks for, actions | Task A9, review round DESIGN-R1, `docs/prompts/09-compliance-review.md` |

## 1. What was reviewed, and how

| Item | Value |
| ----- | ----- |
| Requirements | The 42 requirements with priority P1 in `docs/01-srs.md` v1.2 (v1.3 after this review) |
| Design | `docs/02-architecture.md`, `docs/03-data-model.md`, `docs/04-interfaces.md`, `docs/05-adr/0001-framework.md`, `docs/05-adr/0002-test-data-and-auth.md`, all v1.0 |
| Reviewer | An AI reviewer in a fresh context that follows `.claude/agents/qa-reviewer.md`; read-only; it did not write the design |
| Raw output | `docs/reviews/DESIGN-R1-raw.md`: the compliance table, the list of design parts with no requirement, and 45 findings |
| Decisions | `docs/00-ai-review-log.md`, round DESIGN-R1: 35 accepted, 10 changed, 0 rejected. Drafted by the AI after checking each finding against the evidence; confirmed by me as drafted on 2026-12-27, except finding 42 (decision open, see the log) |
| Checks run for this review | `docs/evidence/design-checks-output.txt` (3 engines, the cart seam with 1 and 2 keys, deleting a user who has an order) and `docs/evidence/reset-observed.txt` (the database reset at 12:00:19 UTC) |

| Status | Meaning |
| ----- | ----- |
| Compliant | The design covers every part of the acceptance criteria and agrees with it |
| Partial | Covered, but a part of the criteria has no design element, or is still marked `[verify]` although task A7 answered it |
| Missing | No design element |
| Conflict | The design states something that the SRS or the A7 record contradicts |

**Main cause of the Partial and Conflict rows**: documents 02, 03 and 04 were written against SRS v1.1, before the 70 checks of task A7, and were not updated when the SRS became v1.2.

## 2. Every P1 requirement against the design

"Status at review" and "What is missing or in conflict" are the reviewer's, unchanged. "Action" is what was changed in v1.1 of the design. "Status after" is the author's own check of the changed documents; it has not been reviewed again.

| Status | At review (design v1.0) | After the actions (design v1.1) |
| ----- | ----- | ----- |
| Compliant | 25 | 41 |
| Partial | 14 | 1 |
| Missing | 0 | 0 |
| Conflict | 3 | 0 |
| Total | 42 | 42 |

| Requirement | Design elements that cover it | Status at review | What is missing or in conflict | Action | Status after |
| ----- | ----- | ----- | ----- | ----- | ----- |
| FR-AUTH-01 | 02 row 76, section 3 row "Login, Register, Forgot password"; 04 IF-02; 03 process 1, store D1, entity USER; ADR-0002 Decision 1 (throwaway users) | Partial | The outcome seen in V01 (browser ends on `/auth/login`, no token stored, no message, D49) is in no design element: the auth flow in 02 section 5 starts at login and has no registration step. Finding 11 | Registration step added to the auth flow and to the facts table (02 section 5), with D49 | Compliant |
| FR-AUTH-02 | 02 row 76 (range FR-AUTH-01..07); 04 overview row IF-02 (range); 03 process 1 (range) | Partial | Cited only inside ranges. The IF-02 detail table leaves it out, and 04 section 4 does not list it as a screen rule, so no element states "no request is sent" for the 12 messages. Finding 12 | Added as a screen rule in 04 section 4 (rests on IF-02, D19); the endpoint mapping no longer cites it for `POST /users/register`, because the rule sends no request | Compliant |
| FR-AUTH-03 | 02 row 76; 04 IF-02 (request rule and the 422 example); 03 entity USER rule | Compliant | — | None needed | Compliant |
| FR-AUTH-06 | 02 row 76; 04 IF-02 (409, contract test 4); 03 USER `email` unique, test idea 1 | Compliant | — | None needed | Compliant |
| FR-AUTH-08 | 02 row 77, section 5 flow and fact "Storage in the browser"; 04 IF-01, IF-03, IF-21; 03 process 1, store B1 | Compliant | — | None needed | Compliant |
| FR-AUTH-09 | 02 row 77, section 5 flow (401 branch), T4; 04 IF-01; ADR-0002 Decision 1 | Compliant | — (the wrong-password rule of ADR-0002 is in Finding 30) | None needed | Compliant |
| FR-AUTH-12 | 02 row 81, section 5 flow (sign out), fact "Logout"; 04 IF-03 test 3, IF-21; 03 test idea 16; ADR-0002 Decision 2 step 4 | Partial | IF-21 still says the token is removed at sign-out `[verify: removal]`; V15 confirmed it. Finding 8 | IF-21: removal of the token at sign-out is stated as seen (V15) | Compliant |
| FR-AUTH-13 | 02 row 78, context box "Email delivery"; 04 IF-04; 03 process 1; ADR-0002 C7, Decision 1, Decision 3 ("Never" row) | Partial | IF-04 still marks the 200 answer and "does the old password still work" as `[verify]`; V10 answered both (D15). Contract tests 1 and 2 have no expected result. The "Email delivery" box has no evidence. Findings 4, 9, 21 | IF-04 rewritten with both answers and 3 contract tests that assert the requirement (D5, D15 as live differences); the "Email delivery" box removed | Compliant |
| FR-AUTH-14 | 02 section 5 fact "Route guard in the UI"; 04 section 4 row FR-AUTH-14 | Compliant | — (the row's cross-reference "IF-03 test 1" points at the wrong test, Finding 14) | Cross-reference corrected to IF-03 test 7 (new: no token and malformed token → 401) | Compliant |
| FR-CAT-01 | 02 rows 49 and 51, section 3 row Home, S5, S9, T2; 04 IF-06; 03 process 2, store D2, entity PRODUCT | Partial | No element says that the home page always sends `between=price,1,100` and `is_rental=false`; the criterion "no rental item, no price outside 1 to 100" and the oracle of S9 depend on it. Finding 13 | IF-06 row "Default request of the UI"; seam S9 applies the same two limits | Compliant |
| FR-CAT-02 | 02 rows 49 and 51, S6, S7; 04 IF-06 (paging keys, `page`) | Compliant | — (S6 "no marker for paging" is still open; A7 did not check it) | None needed | Compliant |
| FR-CAT-03 | 02 rows 57 and 58, S6; 04 IF-07 | Partial | IF-07 test 4 (missing `q`) is `[verify]`; V20 answered it. The second half of the criterion (every product whose name contains the term is returned, D18) has no contract test. Findings 8, 10 | IF-07 test 4 states 200 with 0 products; test 5 added for completeness (expected to fail, D18) | Compliant |
| FR-CAT-08 | 02 rows 15, 16, 19, 49, 51; 04 IF-06 (`by_category`), IF-09; 03 entity CATEGORY, test idea 12 | Conflict | 03 test idea 12 expects, at API level, that a parent category ID returns the products of its children; V21 and API-09 say a parent ID alone returns 0 products and the UI sends the sub-category IDs (D27). IF-06 describes `by_category` as one ID. Finding 2 | 03 test idea 12 is the UI rule; new idea 19 is the API rule; IF-06 describes the comma-separated IDs and the parent-alone case (D27) | Compliant |
| FR-PROD-01 | 02 rows 52, 59, 61; 04 IF-08; 03 entities PRODUCT, PRODUCT_SPEC | Compliant | — (PRODUCT has no `description` attribute, Finding 25) | `description` added to entity PRODUCT | Compliant |
| FR-PROD-04 | 02 row 52, T9; 04 IF-08 (`in_stock`); 03 test idea 10; ADR-0002 Consequence 3 | Compliant | — (the test may be skipped when no such product exists, Finding 44) | T9 and ADR 0002 consequence 4: a skipped P1 test makes the run incomplete | Compliant |
| FR-CART-01 | 02 rows 9 and 10, T8; 04 IF-10, IF-21 (`cart_quantity`); 03 process 3, stores D3 and B2 | Compliant | — | None needed | Compliant |
| FR-CART-03 | 02 row 11, S4; 04 IF-11; 03 entities CART and CART_ITEM, test idea 4 | Compliant | — (seam S4, Finding 27) | Seam S4 names both storage keys (check E2) | Compliant |
| FR-CART-04 | 02 row 13, S4, T8; 04 IF-11 | Compliant | — | None needed | Compliant |
| FR-CART-06 | 02 row 14, S4, S5, T8; 04 IF-11 | Compliant | — | None needed | Compliant |
| FR-CHK-01 | 04 section 4 row FR-CHK-01 (IF-01, IF-21); 02 S4; 03 process 4, stores B1 and B2 | Compliant | — | None needed | Compliant |
| FR-CHK-02 | 04 section 4 row FR-CHK-02 (IF-03); 02 S3 | Compliant | — | None needed | Compliant |
| FR-CHK-03 | 04 section 4 row FR-CHK-03 (IF-14); 03 entity INVOICE (5 billing fields) | Partial | "The 5 billing fields are required by the API too `[verify]`": V39 answered it (3 fields give 422, postal code and state give 201, D34). Finding 3 | 04 section 4 and IF-14: street, city and country → 422; postal code and state accepted (D34); city and state must be the lookup answer (D33) | Compliant |
| FR-CHK-05 | 04 IF-13 (the 5 method values); 03 entity PAYMENT | Compliant | — | None needed | Compliant |
| FR-CHK-08 | 02 row 47; 04 IF-13 (200, test 1) | Partial | The rule "choosing another method afterwards needs a new check" (V45, D39) is in no design element. Finding 11 | IF-13 row "Screen state (FR-CHK-08)" with D39 | Compliant |
| FR-CHK-09 | 02 row 37, T10; 04 IF-14, IF-12; 03 process 4, test idea 8; ADR-0002 Decision 3 | Conflict | 02 T10 tells the tests to overwrite the looked-up address; V38 shows that such an order gets 422 (D33). IF-14 also still carries 3 `[verify]` tags that V39 to V41 answered and has no element for 2 clicks on "Confirm" (D37). Findings 1, 3 | T10 rewritten to the lookup rule; IF-14 errors and tests rewritten from V38 to V42, with the double order (D37) | Compliant |
| FR-CHK-10 | 02 rows 36 and 37; 04 IF-14, IF-15; 03 test idea 4 | Compliant | — | None needed | Compliant |
| FR-ACC-04 | 02 row 79; 04 IF-05; ADR-0002 Decision 1 | Partial | IF-05 marks the status of a wrong current password as `[verify]`; V16 gives 400 with a body. The empty-fields case (V17, D14) is not in IF-05. Finding 5 | IF-05: 400 with its body for a wrong current password; the empty-body case with D14 | Compliant |
| FR-ACC-07 | 02 row 36; 04 IF-15; 03 process 5, store D4 | Compliant | — | None needed | Compliant |
| FR-ADM-01 | 02 section 2 table, section 5 facts "Role check" and "Route guard in the UI"; 04 section 4 row FR-ADM-01 (IF-21, IF-03, IF-18) | Partial | The route-guard fact names guests only. The customer case (ends on `/auth/login` and stays signed in, V58) is in no element. Finding 11 | Route-guard fact and 04 section 4 have the customer case (V58) | Compliant |
| API-01 | 02 row 77, section 5 flow and facts; 04 IF-01 | Compliant | — | None needed | Compliant |
| API-02 | 02 row 77; 04 IF-01 (both 401 bodies) | Compliant | — | None needed | Compliant |
| API-03 | 02 row 76; 04 IF-02; 03 entity USER, test ideas 1 and 18 | Compliant | — (entity USER has no address attributes, Finding 25) | Address attributes added to entity USER | Compliant |
| API-04 | 02 row 80; 04 IF-03, common error E-401 | Partial | API-04 names 5 endpoints; only `GET /users/me` (row 80, IF-03) cites it. Rows 25, 31, 32, 36 and IF-15, IF-16, IF-17 do not. No contract test asserts the 401 for no token or a malformed token. Finding 14 | 4 more endpoint rows and IF-15, IF-16, IF-17 cite API-04; IF-03 test 7 asserts the 401 | Compliant |
| API-05 | 02 rows 75 and 65 to 71, section 5 fact "Role check"; 04 IF-18 test 1, IF-20 test 1 | Compliant | — | None needed | Compliant |
| API-07 | 02 row 81, section 5 flow; 04 IF-03; 03 test idea 16 | Compliant | — | None needed | Compliant |
| API-08 | 02 rows 49 and 51; 04 IF-06 | Compliant | — | None needed | Compliant |
| API-10 | 02 row 52; 04 IF-08 | Compliant | — | None needed | Compliant |
| API-11 | 02 rows 9 to 14, S1; 04 IF-10, IF-11; 03 process 3, entity CART | Compliant | — | None needed | Compliant |
| API-13 | 02 row 37, T10; 04 IF-14; 03 process 4, entity INVOICE, test ideas 4, 8, 9, 15; ADR-0002 Decision 3 | Conflict | 02 T10 and 04 IF-12 contradict the rule that city and state must be the lookup's answer (V38, D33); IF-14 does not state the rule and calls the 422 "cause unknown". 03 gives "at least 1 line" and "exactly 1 payment" per invoice, which V40 and V41 disprove for the live app. Findings 1, 3, 24 | Same as FR-CHK-09; the data model shows the expected rule (at least 1 line, 1 payment) beside the live one (D35, D36) | Compliant |
| API-14 | 02 rows 36, 39, 42, 43; 04 IF-15; 03 test idea 5; ADR-0002 Consequence 4 | Partial | IF-15 still says "403 or 404 `[verify]`" (V50: 404). No element covers another customer's invoice PDF or PDF status (V51, D41). IF-15 test 4 has no positive control. Finding 6 | IF-15: 404 fixed, PDF and PDF status of another customer covered (D41), owner's 200 in the same test | Compliant |
| API-15 | 02 rows 83 to 86, section 5 fact "Ownership check"; 04 IF-05, IF-18; 03 test idea 5 | Partial | IF-05: "403 or 404 `[verify]`" for another user's ID (V49: 403 with a body), `password` required `[verify]` (V48: not required). No element for "a `PATCH` of the caller's own `role` gives no admin rights". Finding 5 | IF-05: 403 with its body, `password` not required, the role `PATCH` test | Compliant |
| API-22 | 02 rows 2, 4, 6, 18, 22, 24, 30, 44, 50, 53, 55, T7, question A3; 04 IF-19, IF-20 | Partial | IF-19 and IF-20 still carry `[verify]` on every auth statement; V52, V54 and V62 answered them (D40, D43, D44). IF-19 test 1 has no expected result. Row 29 (`POST /messages/{messageId}/reply`) does not cite API-22. Findings 7, 9, 19 | IF-19 and IF-20 state the expected 401, 403 and 2xx beside the live answers (D40, D43, D44); the reply endpoint cites API-22. Still not executed: creating a product with no token | Partial |

API-22 stays Partial: its criteria include "create a product with no token → 401", which was not executed in task A7 because the product would appear in the shared catalog. The interface states the expected value; the test will be run with a product the test itself removes, or the case is listed as not tested in the test plan (task B1).

## 3. Design parts that no requirement asks for

The reviewer listed 36 elements that cite no SRS ID, or cite one that does not ask for them. Each has a decision: keep (with the reason), fix the citation, or remove.

| # | Design element | Where | Why no requirement asks for it (reviewer) | Decision | Detail |
| - | ----- | ----- | ----- | ----- | ----- |
| U1 | `PUT /invoices/{invoiceId}`, `PATCH /invoices/{invoiceId}` | 02 rows 40, 41 | No requirement names them. V50 probed the `PATCH` for API-14 (404 for another customer) | **Keep, no test** | The brief asks for all endpoints in the table. No requirement, so no test; `PATCH` was only probed for API-14 |
| U2 | `GET /invoices/search`, `QUERY /invoices/search` | 02 rows 45, 46; 04 IF-20 operations | No requirement asks for an order search. The admin UI does call the `QUERY` form (`verify-ui-output.txt` line 983) | **Keep, no test** | The admin orders page sends the `QUERY` form, so the call is real. No requirement asks for an order search; the mapping says "— (none)" and IF-20 lists it as a call of the page only |
| U3 | `POST`, `PUT`, `DELETE` on `/products/{productId}/specs` | 02 rows 60, 62, 63 | No requirement on managing product specifications | **Keep, no test** | Listed because the brief asks for all endpoints; managing product specifications is in no requirement |
| U4 | `GET /product-specs/names` | 02 row 64; section 3 row Home | Called on every catalog page load, but no requirement uses its answer | **Keep, no test** | Called on every catalog page load; no requirement uses its answer |
| U5 | `GET /sales-stream`; group "Report, Stream" | 02 row 72; container diagram | Out of scope (SRS 1.2) | **Keep, no test** | Out of scope (SRS 1.2) |
| U6 | TOTP: `POST /totp/setup`, `POST /totp/verify`; box "TOTP 2 operations" and its arrow; fact "Second factor"; `POST /totp/setup` in the Account row; attribute `USER.totp_enabled` | 02 rows 73, 74, container diagram, section 5, section 3; 03 ER model | Out of scope (SRS 1.2) | **Keep, no test** | Two-factor login is out of scope (SRS 1.2). The endpoints exist and the profile page calls one, so the rows and the box stay; no test is written |
| U7 | `GET /products/{productId}/specs` and `/specs/{specId}` | 02 rows 59, 61 | FR-PROD-01 is sourced from `GET /products/{productId}`, which carries `specs[]` (IF-08). These two calls are in no evidence file | **Mapping removed** | The two calls are in no evidence file; FR-PROD-01 is served by `GET /products/{productId}`. The mapping now says "— (none)" |
| U8 | Brand and category search: `GET` and `QUERY /brands/search`, `/categories/search` | 02 rows 7, 8, 20, 21; 04 IF-19 operations | Neither criterion mentions a search. The UI uses `QUERY /brands/search` (`verify-ui-output.txt` line 932) | **Mapping removed** | FR-ADM-03 and FR-ADM-09 name no search. The mapping says "— (none)"; IF-19 names the `QUERY` form as what the UI sends |
| U9 | `GET /categories/tree/{categoryId}`; `QUERY /users/search` | 02 rows 19, 88 | The requirements are sourced from `GET /categories/tree` and `GET /users/search`; these two forms are in no evidence file `[verify]` | **Changed** | `GET /categories/tree/{categoryId}`: "— (none)". `QUERY /users/search` stays under FR-ADM-06: it is the same search as the `GET` form; which form the admin UI sends is `[verify]` |
| U10 | Endpoint rows that cite UI-only rules through a range | 02 row 76 (FR-AUTH-02), row 77 (FR-AUTH-10), row 26 (FR-CON-02, FR-CON-05) | FR-AUTH-02, FR-AUTH-10 and FR-CON-02 say that no request is sent; FR-CON-05 is the admin list (`GET /messages`), not `POST /messages` | **Fixed** | The mapping cites a requirement only when its criteria need the call: FR-AUTH-02, FR-AUTH-10 and FR-CON-02 are no longer cited by an endpoint; FR-CON-05 moved to `GET /messages` |
| U11 | One bulk citation for all 4 favourites operations | 02 rows 31 to 34 | `GET /favorites` and `GET /favorites/{favoriteId}` are not asked for by FR-PROD-05 or FR-PROD-06 (add a favourite); only API-16 and NFR-06 ask for the read by ID | **Fixed** | One rule per operation: list, add, read by ID and delete each cite only what asks for them |
| U12 | Cloudflare box and its 5 arrows | 02 context diagram and table | Neither asks for a content delivery network; NFR-03 is HTTPS, NFR-10 is the three engines | **Keep** | Cloudflare is in front of the site (cookie seen) and is testability risk T6. It now cites no requirement |
| U13 | Google sign-in box | 02 context diagram | No requirement | **Keep** | The button exists on the login page; the box is marked "out of scope" |
| U14 | Email delivery box | 02 context diagram and table | Email delivery is out of scope (SRS 1.2) and no evidence shows a mail being sent (Finding 21) | **Removed** | No mail was ever observed |
| U15 | Payment endpoint as an outside system; the hop "API → payment endpoint" | 02 context diagram; 03 level 0, level 1 and flow table; 04 IF-13 "Between" | These ask for `POST /payment/check` only. The configurable endpoint belongs to admin settings, which are out of scope (SRS 1.2) | **Keep, tagged `[inferred]`** | An admin settings field is the only evidence; 02 and 03 say that no requirement asks for the hop, and 04 no longer shows it in the overview |
| U16 | Postcode lookup provider as an outside system | 02 context diagram, T10; 03 level 0 and level 1; 04 IF-12 "Between" | FR-CHK-04 asks for `GET /postcode-lookup`; no requirement asks for an outside provider (Finding 21) | **Removed** | The spec says the default source is inside the API |
| U17 | Database box | 02 context diagram and table | A section and a question, not a requirement ID | **Keep** | Needed to explain the reset; tagged `[inferred]`, cites the environment section, no requirement |
| U18 | JWT structure: fact "Token type"; IF-01 contract test 2; IF-21 contract test 1 | 02 section 5; 04 IF-01, IF-21 | API-01 asks for a non-empty string, `token_type` and `expires_in`; no requirement asks for 3 parts or for the claims `sub`, `exp`, `iat`, `role` | **Keep as facts, not as tests** | The token claims are needed to read the lifetime (API-06). The 2 contract tests on the token's form are not automated (04 section 1) |
| U19 | Fact "Two logins of one account" | 02 section 5 | Cites no ID. Since v1.2 API-06 asks for it ("Two logins of one account get independent tokens") | **Fixed** | The fact cites API-06 |
| U20 | Seams S2, S5, S7, S9, S11 | 02 section 6 | No SRS ID. S2 rests on SRS 2.3; S11 (buggy version) is out of scope except task B9 | **Fixed** | Every seam has an "SRS IDs" cell; S5, S8 and S11 say "none" because they serve the test design only |
| U21 | Seam S8, network interception | 02 section 6 | NFR-12 counts real answers of status 500 or more; NFR-05 is the real token lifetime. Neither asks for a replaced answer; ADR-0002 says such tests count for no requirement (Finding 28) | **Fixed** | S8 cites no requirement; a `@mocked` test is not counted as coverage (finding 28) |
| U22 | Risks T1 to T12 | 02 section 7 | The risk table has no SRS ID column (Finding 20) | **Fixed** | Every risk has an "SRS IDs" cell |
| U23 | Data stores D1 to D6, B1, B2 | 03 section 3 | The store table has no SRS ID column (Finding 20) | **Fixed** | 03 section 7 gives every store its SRS IDs |
| U24 | The 14 entities and the 15 cardinality rows | 03 section 4 | Neither table has an SRS ID column (Finding 20) | **Fixed** | 03 section 7 gives every entity its SRS IDs; a cardinality row traces through its two entities |
| U25 | Discount and location attributes: `CART.additional_discount_percentage`, `CART.lat`, `CART.lng`, `CART_ITEM.discount_percentage`, `INVOICE_LINE.discount_percentage`, `INVOICE_LINE.discounted_price`, `PRODUCT.is_location_offer` | 03 ER model | No requirement; the discount rules are open (Q41) | **Keep, marked "none"** | The attributes are in the live answers; the discount rules are open (Q41), so no test uses them |
| U26 | Entity PRODUCT_IMAGE and its relationship | 03 ER model | Used only by the admin product form (FR-ADM-04, still `[verify]`) | **Keep** | FR-ADM-04: the product form picks an image |
| U27 | Section 5, order status values and transitions | 03 section 5 | Cites no ID; FR-ADM-05 and API-22 are the nearest | **Fixed** | Section 5 cites FR-ADM-05 and API-22 and the new question Q51 |
| U28 | Test idea 7, a cart read and changed from another session | 03 section 6 | NFR-06 says "Carts are not covered: they have no owner (Q36)" | **Fixed** | Test idea 7 cites API-11 only and says it is no access-control test (Q36) |
| U29 | Test idea 15, two orders at the same moment get different invoice numbers | 03 section 6 | API-13 asks for the format `INV-\d{10}`, not for uniqueness under parallel orders | **Keep as exploratory idea** | Test idea 15 cites no requirement and says so; it is not a test of a requirement |
| U30 | Test idea 18, field length limits | 03 section 6 | FR-AUTH-02 is the empty-field rule; it sets no length limit | **Fixed** | Test idea 18 cites FR-ACC-03 instead of FR-AUTH-02 |
| U31 | Level-0 flow "Guest ↔ system" | 03 section 2 table | FR-AUTH-12 (sign out), FR-AUTH-17 (expired session) and FR-AUTH-18 (admin) are not guest flows | **Fixed** | Sign-out and the expired session moved to the customer flow, FR-AUTH-15 and FR-AUTH-18 to the admin flow |
| U32 | IF-21 Browser storage | 04 overview and IF-21 | FR-AUTH-08 and FR-AUTH-12 do not ask for a storage key. FR-CHK-11, which does ("`sessionStorage` has no `cart_id`"), is not cited | **Changed** | FR-CHK-11 added. FR-AUTH-08 and FR-AUTH-12 stay: their tests read the storage key to see the signed-in state |
| U33 | Contract tests that check something no requirement states: IF-03 test 1 (`role` key), IF-08 test 4 (related list without the product itself), IF-09 tests 3 and 4, IF-12 test 2 (echo of the request) | 04 section 3 | The cited requirements do not contain these rules | **Not automated** | The 5 contract tests stay in 04 as observations of the form; they become tests only if a requirement is added first (04 section 1) |
| U34 | ADR-0001 criteria and settings justified by a brief task only: "Parallel runs on one machine", "Report and failure evidence", "Parts to install", Retries, Trace and video, Reporters | ADR-0001 sections 3 and 6 | No SRS ID | **Keep** | These criteria come from the brief (tasks B7, B8), which is a requirement on the project, not on the product |
| U35 | Rule "a `@mocked` test counts for no requirement" | ADR-0002 section 4, options table | By its own wording it serves no requirement (Finding 28) | **Fixed** | See finding 28 |
| U36 | Rules "at most 15 orders and 5 messages per full run", the run marker, `.auth/` in `.gitignore` | ADR-0002 Decision 2 step 6, Decision 3 | No SRS ID; SRS 2.3 is the nearest | **Keep** | Project rules from the brief and CLAUDE.md (do not flood a shared demo, unique data, no secrets in Git); SRS 2.3 is the nearest product-side source |

Totals: 16 kept, 18 fixed or changed, 2 removed. No requirement was added to the SRS for any of them: none is a behaviour that a user of the shop needs and that the SRS lacks.

## 4. What changed outside the design

| Document | Change | Finding |
| ----- | ----- | ----- |
| `docs/01-srs.md` v1.3 | NFR-12: the 500 on refresh for a guest is inside the journey, so the measure is not met on the normal version (D24) | 16 |
| `docs/01-srs.md` v1.3 | Section 2.2 and Q26: a second reset was seen, 1 hour after the first | 35 |
| `docs/01-srs.md` v1.3 | New open question Q51: is any order status transition forbidden? | 26 |
| `docs/evidence/tools/endpoint-table.js` | 13 mapping rules changed (62 rules now); 18 operations now have no requirement (11 before) | 14, 19 |

## 5. Decisions that are mine to take

| # | Decision | Where |
| - | ----- | ----- |
| 1 | Confirm or overrule the 45 drafted decisions of round DESIGN-R1 | `docs/00-ai-review-log.md` |
| 2 | O-1: `CLAUDE.md` says "Login once … reuse a saved storage state"; with a 300-second token the design re-logs in through the API after 200 seconds | ADR 0002, section 6 |
| 3 | O-2: `CLAUDE.md` says "Never lock an account"; FR-AUTH-11 can only be tested by locking a throwaway user | ADR 0002, section 6 |
| 4 | Accept the two ADRs (status "Proposed") | `docs/05-adr/` |

## 6. Open points after this review

| # | Point | Closed in |
| - | ----- | ----- |
| 1 | The 14 lines of `docs/04-interfaces.md` that still carry `[verify]` (listed in its section 6) | Test plan: each becomes a test, or is listed as not tested |
| 2 | Whether the reset runs every hour on every day (2 observations so far) | Execution report, task B8 |
| 3 | Cloudflare and the three engines on a CI runner | Task B7 |
| 4 | The design v1.1 was not reviewed a second time | A second round only if I ask for one |
