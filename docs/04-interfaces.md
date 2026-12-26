# Toolshop — Interfaces and integration points v1.1

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First version: 22 interfaces with request, response, auth, errors, contract tests and SRS IDs; a table for the 5 P1 screen rules | Task A6, `docs/prompts/06-interfaces.md` |
| 1.1 | 2026-12-26 | Brought in line with SRS v1.3 and the 70 checks of task A7: 33 statements that were `[verify]` now carry the value seen and its check number; every contract test has an expected result; the address rule of `POST /invoices` (D33) replaces "never assert on the lookup"; 10 more error shapes; both cart keys for the cart seam; the 9 open questions are closed | Review round DESIGN-R1, findings 1 to 14, 19, 27, 43, 45 (`docs/00-ai-review-log.md`) |

This version traces to `docs/01-srs.md` v1.3 and to `docs/evidence/a7-verification.md` (V01 to V70).

## 1. How to read this document

An interface is a place where two parts exchange data in an agreed form. A **contract test** checks the form (status, fields, types, error shape), not the business result.

- **Request** and **Response** list only fields that are in `docs/evidence/openapi.json` or in a live answer.
- **Seen** means observed live on 2026-12-26 (`api-probe-run2.txt`, `ui-dump-*.txt`). **Seen, Vnn** means checked in task A7; the number points to `docs/evidence/a7-verification.md`. **Spec** means taken from the spec and not yet observed; these carry `[verify]`. Where the live answer differs from the requirement, the row gives the **expected** value of the SRS first and then the live value with its D-number: a test asserts the expected value.
- Base URL for all API interfaces: `https://api.practicesoftwaretesting.com`. Bodies are JSON unless stated.
- Common error answers, used below by name:

| Name | Status | Body | Seen |
| ----- | ----- | ----- | ----- |
| E-401 | 401 | `{"message":"Unauthorized"}` | Yes |
| E-403 | 403 | `{"message":"Forbidden"}` | Yes |
| E-404 | 404 | `{"message":"Requested item not found"}` | Yes |
| E-405 | 405 | `{"message":"Method is not allowed for the requested route"}` | Yes |
| E-422a | 422 | `{"<field>":["<text>"]}` (register, messages) | Yes |
| E-422b | 422 | `{"message":"<text>","errors":{"<field>":["<text>"]}}` (carts, payment) | Yes |
| E-400 | 400 | `{"success":false,"message":"<text>"}` (change password) | V16 |
| E-401L | 401 | `{"error":"Unauthorized"}` or `{"error":"Invalid login request"}` (login only) | Yes |
| E-401T | 401 | `{"message":"Token is not valid"}` (refresh with a token that was already refreshed) | V13 |
| E-403U | 403 | `{"error":"You can only update your own data."}` (another user's record); `{"error":"Account disabled"}` (login) | V49, V09 |
| E-404U | 404 | `{"error":"You are not authorized to view this user."}` (another user's record) | V49 |
| E-404C | 404 | `{"message":"Cart not found"}` (add to an unknown cart) | V33 |
| E-409 | 409 | 3 texts: `{"message":"Duplicate Entry"}` (favourite), "A brand already exists with this slug.", "Seems like this customer is used elsewhere." | V53, V59, V61 |
| E-423 | 423 | `{"error":"Account locked, too many failed attempts. Please contact the administrator."}` | V08 |
| E-500 | 500 | `{"message":"Server Error"}` (refresh with no token, possible defect D24) | V13 |

The error bodies are not uniform: the key is `error` in some answers and `message` in others (SRS gap D17, API-18). A test names the shape it expects.

A contract test is automated only when a requirement of its interface states the rule. 7 contract tests describe the form of an answer that no requirement asks for; they stay in this document as observations and are not automated unless a requirement is added first (`docs/06-compliance-review.md`, U18 and U33): IF-01 test 2, IF-03 test 1, IF-08 test 4, IF-09 tests 3 and 4, IF-12 test 2, IF-21 test 1.

## 2. Overview

| ID | Interface | Between | Auth | SRS IDs |
| ----- | ----- | ----- | ----- | ----- |
| IF-01 | Login | UI / client → API | None | FR-AUTH-08, FR-AUTH-09, FR-AUTH-11, FR-AUTH-15, FR-AUTH-16, API-01, API-02 |
| IF-02 | Register | UI / client → API | None | FR-AUTH-01, FR-AUTH-03..07, API-03 |
| IF-03 | Session: current user, refresh, logout | UI / client → API | Token | FR-AUTH-12, FR-AUTH-17, FR-ACC-02, API-04, API-06, API-07, NFR-05 |
| IF-04 | Forgot password | UI → API | None | FR-AUTH-13, NFR-07 |
| IF-05 | Profile update and password change | UI → API | Token (owner) | FR-ACC-03, FR-ACC-04, FR-ACC-05, API-15, NFR-06 |
| IF-06 | Product list | UI / client → API | None | FR-CAT-01, FR-CAT-02, FR-CAT-06..11, FR-CAT-14, FR-CAT-15, API-08, API-09, NFR-01 |
| IF-07 | Product search | UI / client → API | None | FR-CAT-03..05, API-09 |
| IF-08 | Product details and related products | UI / client → API | None | FR-PROD-01, FR-PROD-03, FR-PROD-04, FR-PROD-07, API-10 |
| IF-09 | Category tree and brands | UI → API | None | FR-CAT-08, FR-CAT-09, FR-CAT-12 |
| IF-10 | Cart: create and add | UI / client → API | None | FR-CART-01, FR-CART-02, API-11, API-12 |
| IF-11 | Cart: read, change, remove, delete | UI / client → API | None | FR-CART-03..07, API-11, API-12 |
| IF-12 | Postcode lookup | UI / client → API | None | FR-CHK-04, API-13 |
| IF-13 | Payment check | UI → API | None | FR-CHK-05..08, API-19 |
| IF-14 | Place order | UI / client → API | Token | FR-CHK-03, FR-CHK-09..11, API-13 |
| IF-15 | Invoices: list, details, PDF | UI / client → API | Token (owner or admin) | FR-ACC-07..09, API-04, API-14, NFR-06 |
| IF-16 | Favourites | UI / client → API | Token (owner) | FR-PROD-05, FR-PROD-06, FR-ACC-06, API-04, API-16, NFR-06 |
| IF-17 | Contact messages | UI / client → API | None to send; token to read | FR-CON-01..06, FR-ACC-10, API-04, API-17 |
| IF-18 | Admin: users | Admin UI → API | Token (admin) | FR-ADM-06, FR-ADM-10, FR-AUTH-11, FR-AUTH-16, API-05, API-15, API-20, NFR-04 |
| IF-19 | Admin: brands, categories, products | Admin UI → API | See IF-19 | FR-ADM-03, FR-ADM-04, FR-ADM-09, API-20, API-22 |
| IF-20 | Admin: orders, message handling, reports | Admin UI → API | Token (admin) | FR-ADM-02, FR-ADM-05, FR-ADM-07, FR-ADM-08, API-05, API-22 |
| IF-21 | Browser storage | SPA ↔ browser | — | FR-AUTH-08, FR-AUTH-12, FR-AUTH-17, FR-CART-07, FR-CHK-11 |
| IF-22 | Guest checkout | Client → API | None | API-21 |

Not given an interface ID because they are out of scope (SRS 1.2): Google sign-in, TOTP (`/totp/*`), the live activity stream (`GET /sales-stream`), admin settings.

## 3. Interfaces

### IF-01 Login

| Item | Value |
| ----- | ----- |
| Operation | `POST /users/login` |
| Auth | None |
| Request | `email` (string, required), `password` (string, required) |
| Response 200 | `access_token` (string, JWT), `token_type` = "bearer", `expires_in` = 300 (seen) |
| Errors | 401 `{"error":"Unauthorized"}` unknown user or wrong password (seen); 401 `{"error":"Invalid login request"}` empty body (seen); 403 `{"error":"Account disabled"}` (seen, V09); 423 `{"error":"Account locked, too many failed attempts. Please contact the administrator."}` on every login after 3 failed ones in a row, also with the correct password (seen, V08); 400 "Invalid or expired token" (spec, not seen `[verify]`) |
| Contract tests | 1. 200 body has exactly the 3 keys with the stated types. 2. The token has 3 dot-separated parts and its payload has `sub`, `exp`, `iat`, `role`, with `exp − iat` = 300. 3. A 401 body has the key `error` and no `access_token`. 4. The response `content-type` is `application/json` |
| SRS IDs | FR-AUTH-08, FR-AUTH-09, FR-AUTH-11, FR-AUTH-15, FR-AUTH-16, API-01, API-02 |

### IF-02 Register

| Item | Value |
| ----- | ----- |
| Operation | `POST /users/register` |
| Auth | None |
| Request | Required: `first_name` (≤ 40), `last_name` (≤ 20), `email` (≤ 256), `password` (≥ 8, upper, lower, digit, symbol). Optional: `dob` (date, 18 to 75 years ago), `phone` (≤ 24), `address.street` (≤ 70), `address.house_number` (≤ 10), `address.city` (≤ 40), `address.state` (≤ 40), `address.country` (≤ 40), `address.postal_code` (≤ 10) |
| Response 201 | `id`, `first_name`, `last_name`, `email`, `dob`, `phone`, `created_at`, `address{street, house_number, city, state, country, postal_code}`; no `password` (seen) |
| Errors | E-422a with one key per failing field, for example `{"password":["The password field must be at least 8 characters."]}` (seen); 409 `{"email":["A customer with this email address already exists."]}` (seen) |
| Contract tests | 1. 201 body has `id` (26 characters) and never `password`. 2. Empty body → 422 with exactly the keys `first_name`, `last_name`, `email`, `password`. 3. Each 422 value is an array of strings. 4. Duplicate → 409 with the key `email`. 5. Length pairs 40/41 (first name) and the spec limits `[verify]` |
| SRS IDs | FR-AUTH-01, FR-AUTH-03..07, API-03 |

### IF-03 Session: current user, refresh, logout

| Item | Value |
| ----- | ----- |
| Operations | `GET /users/me`, `GET /users/refresh`, `GET /users/logout` |
| Auth | Bearer token |
| Request | No body |
| Response 200 | `me`: `id`, `provider`, `first_name`, `last_name`, `phone`, `dob`, `email`, `totp_enabled`, `created_at`, `address{}`; for an admin also `enabled`, `role`, `failed_login_attempts` (seen). `refresh`: same shape as IF-01 (seen). `logout`: `{"message":"Successfully logged out"}` (seen) |
| Errors | E-401 with no token, a malformed token, the token used before a refresh, or a token after logout (all seen); `refresh` with no token → 401 expected, live E-500. The app makes this call on every page load of a guest, so the 500 is in every guest session (possible defect D24, V13; `verify-ui-output.txt`, guest-redirects) |
| Contract tests | 1. `me` for a customer has no `role` key; for an admin `role` = "admin". 2. After `refresh`, the new token returns 200 on `me` and the old token returns 401. 3. After `logout`, the token returns 401. 4. A token returns 200 at 290 seconds and 401 at 310 seconds (seen, V12). 5. `refresh` with the old token after a refresh → 401 `{"message":"Token is not valid"}` (seen, V13). 6. `refresh` with no token → 401 expected; live 500 (possible defect D24, V13). 7. `GET /users/me` with no token and with a malformed token → E-401 (API-04) |
| SRS IDs | FR-AUTH-12, FR-AUTH-17, FR-ACC-02, API-04, API-06, API-07, NFR-05 |

### IF-04 Forgot password

| Item | Value |
| ----- | ----- |
| Operation | `POST /users/forgot-password` |
| Auth | None |
| Request | `email` (string) |
| Response 200 | `{"success":true}` for a registered throwaway account (seen, V10); an unknown email → 422 "The selected email is invalid." (seen, V10; possible defect D5). The spec states the call sets the password to a fixed value, and the old password stops working at once (seen, V10; possible defect D15) |
| Errors | Empty email: the form shows "Email is required" and sends nothing (FR-AUTH-13) |
| Contract tests | Only with an unknown email or a throwaway account (SRS 2.3). 1. Throwaway account → 200 `{"success":true}`. 2. Unknown email → the same status and body as test 1 (NFR-07); live 422 "The selected email is invalid." (possible defect D5, V10). 3. Throwaway account: the old password still logs in after the call (FR-AUTH-13: no password is changed by the request alone); live: the old password → 401 (possible defect D15, V10) |
| SRS IDs | FR-AUTH-13, NFR-07 |

### IF-05 Profile update and password change

| Item | Value |
| ----- | ----- |
| Operations | `PUT /users/{userId}` (also `PATCH`), `POST /users/change-password` |
| Auth | Bearer token of the owner |
| Request | `PUT`: `first_name`, `last_name`, `email`, `phone`, `dob`, `address{}`; the spec also lists `password` as required, but a `PUT` without it → 200 (seen, V48). `change-password`: `current_password`, `new_password`, `new_password_confirmation` |
| Response 200 | `{"success":true}` (seen, V16, V48) |
| Errors | E-401 without a token (seen, V48); another user's ID: `GET` → 404 `{"error":"You are not authorized to view this user."}`, `PUT` and `PATCH` → 403 `{"error":"You can only update your own data."}`, `DELETE` → 403 (seen, V49); another account's email → 409 expected, live 403 with a raw database error (possible defect D25, V48); 422 for an empty first name, a first name of 41 characters, a last name of 21 characters, a phone of 25 characters (seen, V48); wrong current password → 400 `{"success":false,"message":"Your current password does not matches with the password."}` (seen, V16); confirmation differs → 422 "The new password field confirmation does not match." (seen, V16); empty change-password body → 400 with the "current password" message instead of required-field messages (possible defect D14, V17) |
| Contract tests | 1. Owner update → 200 and `GET /users/me` shows the new value. 2. Another user's ID: `GET` → E-404U, `PUT` and `PATCH` → E-403U, and the record is unchanged; the owner reads it with 200 in the same test. 3. No token → 401. 4. Change password with a wrong current password → E-400 with "Your current password does not matches with the password.", and the old password still logs in (throwaway account only). 5. `PATCH` of the caller's own `role` to "admin" → `GET /users` with that token still answers 403 (API-15, V49). 6. Another account's email → 409; live 403 with a database error text (possible defect D25). 7. Change password with an empty body → 422 naming the 3 required fields; live E-400 (possible defect D14, V17) |
| SRS IDs | FR-ACC-03, FR-ACC-04, FR-ACC-05, API-15, NFR-06 |

### IF-06 Product list

| Item | Value |
| ----- | ----- |
| Operations | `GET /products` (query string) and `QUERY /products` (JSON body; this is what the UI uses) |
| Auth | None |
| Request | `page` (integer; the UI sends `"0"` for the first page), `sort` (`name,asc`, `name,desc`, `price,asc`, `price,desc`; the UI also sends `co2_rating,asc` and `co2_rating,desc`), `between` (`price,<min>,<max>`), `by_category` (one sub-category ID, or several separated by commas: the UI sends the IDs of every ticked sub-category, seen in `verify-ui-output.txt`; a parent ID alone gives 0 products, V21, SRS gap D27), `by_brand` (ID), `is_rental` (`true` or `false`); the UI also sends `eco_friendly` (not in the spec) |
| Response 200 | `current_page`, `data[]`, `from`, `to`, `per_page` = 9, `total`, `last_page`. Each product: `id`, `name`, `description`, `price` (number), `is_location_offer`, `is_rental`, `co2_rating`, `in_stock`, `is_eco_friendly`, `product_image{id, by_name, by_url, source_name, source_url, file_name, title}`, `category{id, name, slug}`, `brand{id, name}` (seen) |
| Errors | A page beyond the last → 200 with `data: []`, `from: null`, `to: null` (seen); an invalid `sort` or `page` value → 200 with the first page of the default list (seen, V25; SRS gap D28); 415 for `QUERY` with a wrong content type (spec, not checked `[verify]`) |
| Contract tests | 1. The 7 paging keys exist with number types; `data.length` ≤ `per_page`. 2. `last_page` = ceil(`total` / `per_page`). 3. Every product has the 12 keys; `price` is a number, `in_stock` a boolean. 4. `GET` and `QUERY` with the same filters return the same `total`. 5. `between=price,1,10` → every `price` is within 1 and 10, both limits included (V22). 6. `by_category=<sub-category ID>` → every product has that `category.id` |
| Default request of the UI | The home page sends `between=price,1,100` and `is_rental=false` with every list call (seen, `feature-inventory.md` Home), so it shows fewer products than `GET /products` without parameters. An expected list computed from the API uses the same two limits |
| SRS IDs | FR-CAT-01, FR-CAT-02, FR-CAT-06..11, FR-CAT-14, FR-CAT-15, API-08, API-09, NFR-01 |

### IF-07 Product search

| Item | Value |
| ----- | ----- |
| Operations | `GET /products/search?q=` and `QUERY /products/search` |
| Auth | None |
| Request | `q` (string, required), `page` (integer) |
| Response 200 | Same paged shape as IF-06 (seen) |
| Errors | No match or empty `q` → 200 with `total` 0 (seen) |
| Contract tests | 1. Paged shape as IF-06. 2. Every returned `name` contains `q` in any letter case. 3. `q=zzzznotfound` → `total` 0 and `data: []`. 4. Missing `q` → 200 with `total` 0 (seen, V20). 5. Completeness: every product of `GET /products` (all pages, no filter) whose `name` contains `q` in any letter case is in the search result (FR-CAT-03, API-09); live: `q=hammer` does not return "Sledgehammer" (possible defect D18, V20) |
| SRS IDs | FR-CAT-03, FR-CAT-04, FR-CAT-05, API-09 |

### IF-08 Product details and related products

| Item | Value |
| ----- | ----- |
| Operations | `GET /products/{productId}`, `GET /products/{productId}/related` |
| Auth | None |
| Request | Path `productId` (ULID) |
| Response 200 | Details: the 12 product keys of IF-06 plus `specs[]{id, product_id, spec_name, spec_value, spec_unit}` (seen). Related: an array of products (seen) |
| Errors | E-404 for an unknown ID (seen) |
| Contract tests | 1. `id` equals the requested ID. 2. `specs` is an array; each has `spec_name` and `spec_value`. 3. Unknown ID → 404 with the key `message`. 4. Related returns an array that does not contain the product itself (seen: 4 products of the same category, V28) |
| SRS IDs | FR-PROD-01, FR-PROD-03, FR-PROD-04, FR-PROD-07, API-10 |

### IF-09 Category tree and brands

| Item | Value |
| ----- | ----- |
| Operations | `GET /categories/tree` (optional `by_category_slug`), `GET /categories`, `GET /brands` |
| Auth | None |
| Request | No body |
| Response 200 | Tree: array of `{id, name, slug, parent_id: null, sub_categories[]{id, name, slug, parent_id, sub_categories: []}}` (seen: 3 roots). Flat categories: array of `{id, name, slug, parent_id}` (seen: 19). Brands: array of `{id, name, slug}` (seen: 2) |
| Errors | None seen: the three calls take no required parameter. An unknown `by_category_slug` was not checked `[verify]` |
| Contract tests | 1. Every root has `parent_id` null. 2. Every child's `parent_id` equals its root's `id`. 3. Every `id` in the tree appears once in the flat list. 4. Every brand has a non-empty `slug` |
| SRS IDs | FR-CAT-08, FR-CAT-09, FR-CAT-12 |

### IF-10 Cart: create and add

| Item | Value |
| ----- | ----- |
| Operations | `POST /carts`, `POST /carts/{id}` |
| Auth | None (seen) |
| Request | Create: no body. Add: `product_id` (string, required), `quantity` (integer, required) |
| Response | Create: 201 `{"id":"<ULID>"}` (seen). Add: 200 `{"result":"item added or updated"}` (seen) |
| Errors | E-422b: "The quantity field is required.", "The selected product id is invalid." (seen); unknown cart → 404 `{"message":"Cart not found"}` on `POST` (seen, V33; a different text from the other 404 answers, D17); out-of-stock product → 4xx expected, live 200 `{"result":"item added or updated"}` (possible defect D31, V32); quantity 100, 1.5 or text → 422 (seen, V31) |
| Contract tests | 1. Create → 201 and a 26-character `id`. 2. Add → 200 with the key `result`. 3. A 422 body has `message` (string) and `errors` (object of arrays). 4. Adding the same product twice leaves one item whose quantity is the sum |
| SRS IDs | FR-CART-01, FR-CART-02, API-11, API-12 |

### IF-11 Cart: read, change, remove, delete

| Item | Value |
| ----- | ----- |
| Operations | `GET /carts/{cartId}`, `PUT /carts/{cartId}/product/quantity`, `DELETE /carts/{cartId}/product/{productId}`, `DELETE /carts/{cartId}` |
| Auth | None (seen) |
| Request | `PUT`: `product_id`, `quantity` (integer ≥ 1) |
| Response | `GET` 200: `id`, `additional_discount_percentage`, `lat`, `lng`, `cart_items[]{id, quantity, discount_percentage, cart_id, product_id, product{}}` (seen). `PUT` 200 `{"result":"item added or updated"}` (seen; the spec says `success`). Both `DELETE`: 204 with no body (seen) |
| Errors | E-422b "The quantity field must be at least 1." for 0 and −1 (seen); E-404 unknown or deleted cart (seen); 100 → 422 "The quantity field must not be greater than 99."; 1.5 and text → 422 "The quantity field must be an integer." (seen, V31). `POST` of 99 and then of 1 for the same product stores 100 (possible defect D30, V31) |
| Contract tests | 1. `cart_items[].product.price` is a number, so a client can compute totals. 2. `PUT` then `GET` shows the new quantity. 3. `DELETE` product → 204 and the item is gone. 4. `DELETE` cart → 204, then `GET` → 404 |
| SRS IDs | FR-CART-03, FR-CART-04, FR-CART-05, FR-CART-06, FR-CART-07, API-11, API-12 |

### IF-12 Postcode lookup

| Item | Value |
| ----- | ----- |
| Operation | `GET /postcode-lookup?country=&postcode=&house_number=` |
| Auth | None |
| Request | `country` (required), `postcode` (required), `house_number` (optional) |
| Response 200 | `street`, `house_number`, `city`, `state`, `country`, `postcode` (seen). The spec says the source is a local generator by default, so the address is made up: the same input gave "Evangeline Lock, South Claudineton, New Hampshire" for country BD |
| Errors | 422 missing required parameter (spec `[verify]`); 502 provider failure (spec, cannot be triggered) |
| Contract tests | 1. 200 body has the 6 string keys. 2. `country`, `postcode` and `house_number` echo the request. 3. Missing `country` → 422 `[verify]`. 4. The same input gives the same answer (seen, V38) |
| Use by other interfaces | The address is made up, so no test compares it with a real place. But `POST /invoices` accepts only this `city` and `state` for the country and postal code (IF-14, V38, SRS gap D33): a test that places an order calls this interface first and sends its `city` and `state`; the street is free |
| SRS IDs | FR-CHK-04, API-13 |

### IF-13 Payment check

| Item | Value |
| ----- | ----- |
| Operation | `POST /payment/check` |
| Auth | None |
| Request | `payment_method`: `bank-transfer`, `cash-on-delivery`, `credit-card`, `buy-now-pay-later` or `gift-card`. `payment_details` by method: bank `{bank_name, account_name, account_number}`; card `{credit_card_number, expiration_date, cvv, card_holder_name}`; pay later `{monthly_installments}`; gift card `{gift_card_number, validation_code}`; cash `{}` |
| Response 200 | `{"message":"Payment was successful"}` (seen) |
| Errors | E-422b with keys such as `payment_details.credit_card_number`, `payment_details.expiration_date` ("must be a date after today"), `payment_details.cvv` (seen). An empty body returned 200 (D4) |
| Screen state (FR-CHK-08) | After a 200 the button reads "Confirm". Choosing another payment method afterwards needs a new check before the order; live: the button stays "Confirm" and the order is placed with the unchecked method (possible defect D39, V45) |
| Contract tests | 1. Cash on delivery with `{}` → 200 with the key `message`. 2. Invalid card → 422 with `errors` keyed by `payment_details.<field>`. 3. Empty body, an unknown method, and 0, 1, 7 or 13 installments → 422 expected; live 200 (possible defects D4 and D38, V44). 4. Accepted formats (seen, V44): card number `dddd-dddd-dddd-dddd`, expiry `MM/YYYY` after today, CVV of 3 or 4 digits, holder name of letters and spaces; bank name of letters and spaces, account number of digits; gift card number of 16 letters or digits and code of 4 letters or digits |
| SRS IDs | FR-CHK-05, FR-CHK-06, FR-CHK-07, FR-CHK-08, API-19 |

### IF-14 Place order

| Item | Value |
| ----- | ----- |
| Operation | `POST /invoices` |
| Auth | Bearer token (customer) |
| Request | Required: `cart_id`, `billing_street`, `billing_city`, `billing_state`, `billing_country`, `billing_postal_code`, `payment_method`, `payment_details` (as IF-13) |
| Response 201 | `id`, `invoice_number` ("INV-2026000009"), `invoice_date`, `user_id`, the 5 billing fields, `subtotal`, `total`, `additional_discount_percentage`, `additional_discount_amount`, `eco_discount_percentage`, `eco_discount_amount`, `created_at` (seen in the browser; the spec says 200) |
| Errors | 401 no token (seen, V39); 422 "The <field> field is required." for a missing `billing_street`, `billing_city`, `billing_country`, `payment_method` or `cart_id`, and for missing `payment_details` (seen, V39); 422 "The selected payment method is invalid." (seen, V39); 422 "The billing_country does not match the entered address. The city does not belong to the selected country." when city and state are not the answer of IF-12 for that country and postal code (seen, V38; SRS gap D33, which explains D12); unknown cart → 404, but an invoice is left behind (possible defect D36, V41); credit card with empty details → 500 and an invoice is left behind (possible defect D36, V41); empty cart → 4xx expected, live 201 with total 0 (possible defect D35, V40); the same cart again → 4xx expected, live 201 and a second invoice (possible defect D37, V42) |
| Contract tests | 1. 201 with `invoice_number` matching `INV-\d{10}`. 2. `user_id` equals the caller's ID. 3. `total` is a number with at most 2 decimals and equals `subtotal` when the discount amounts are 0. 4. No token → 401. 5. A city and state that are not the IF-12 answer → 422 with the text above. 6. An empty cart and an unknown cart → 4xx and the caller's invoice count is unchanged; live 201 and a left-over invoice (possible defects D35, D36). 7. The same cart ordered twice → the second answer is 4xx and 1 invoice exists; live 2 invoices (possible defect D37). 8. Each required field missing in turn → 422; for `billing_postal_code` and `billing_state` the live answer is 201 (possible defect D34, V39) |
| SRS IDs | FR-CHK-09, FR-CHK-10, FR-CHK-11, API-13 |

### IF-15 Invoices: list, details, PDF

| Item | Value |
| ----- | ----- |
| Operations | `GET /invoices?page=`, `GET /invoices/{invoiceId}`, `GET /invoices/{invoice_number}/download-pdf-status`, `GET /invoices/{invoice_number}/download-pdf` |
| Auth | Bearer token. A customer gets own invoices; an admin gets all (seen) |
| Request | `page` (integer); the admin UI also sends `in=status,AWAITING_FULFILLMENT` |
| Response 200 | List: paged shape with `per_page` = 15 (seen). Details: `id`, `invoice_number`, `invoice_date`, `status`, `status_message`, `subtotal`, `total`, discount fields, 5 billing fields, `user_id`, `created_at`, `invoicelines[]{id, invoice_id, product_id, unit_price, quantity, discount_percentage, discounted_price, product{}}`, `payment{payment_method, payment_details}` (seen) |
| Errors | E-401 no token (seen); another customer's invoice → 404 `{"message":"Requested item not found"}` (seen, V50); another customer's invoice PDF → 404 expected, live 200 with the file (possible defect D41, V51); PDF status → 400 `{"status":"NOT_INITIATED"}` for a new invoice, then 200 `{"status":"INITIATED"}`, then `{"status":"COMPLETED"}` within 6 minutes (seen, V47; SRS gap D48) |
| Contract tests | 1. Every row of a customer's list has `user_id` = the caller. 2. Details: Σ (`quantity` × `unit_price`) = `subtotal`. 3. `status` is one of the 5 order states. 4. Another customer's invoice by ID → E-404 with no invoice fields, and the owner reads the same ID with 200 in the same test (API-14). 5. Another customer on `download-pdf` and `download-pdf-status` of that invoice → 403 or 404 and no file (API-14); live 200 with the file (possible defect D41, V51). 6. List and details with no token → E-401 (API-04) |
| SRS IDs | FR-ACC-07, FR-ACC-08, FR-ACC-09, API-04, API-14, NFR-06 |

### IF-16 Favourites

| Item | Value |
| ----- | ----- |
| Operations | `GET /favorites`, `POST /favorites`, `GET /favorites/{favoriteId}`, `DELETE /favorites/{favoriteId}` |
| Auth | Bearer token (customer) |
| Request | `POST`: `product_id` |
| Response | `POST` 201 `{product_id, user_id, id}` (seen; the spec says 200). `GET` 200: array of `{id, user_id, product_id, product{}}` (seen). `DELETE` 204 (seen) |
| Errors | E-401 no token (seen); 409 `{"message":"Duplicate Entry"}` (seen); unknown product → 422 "The selected product id is invalid." (seen, V53); another customer's favourite: `GET` → 404 expected, live 200 with the record; `DELETE` → 204 although nothing is deleted (possible defect D42, V53) |
| Contract tests | 1. `POST` → 201 with `user_id` = the caller. 2. Same product again → 409 with the key `message`. 3. `GET` returns an array, each item with a nested `product`. 4. `DELETE` → 204, then the ID is not in the list |
| SRS IDs | FR-PROD-05, FR-PROD-06, FR-ACC-06, API-16, NFR-06 |

### IF-17 Contact messages

| Item | Value |
| ----- | ----- |
| Operations | `POST /messages`, `POST /messages/{messageId}/attach-file` (multipart), `GET /messages?page=`, `GET /messages/{messageId}` |
| Auth | None to send (a token is used when present); token to read |
| Request | `POST`: `subject` (≤ 120, required), `message` (≤ 250, required), `name` (≤ 120), `email` (≤ 256, "required when not authenticated" in the spec). Attach: form field `file` |
| Response 200 | `POST`: `id`, `name`, `email`, `subject`, `message`, `status` = "NEW", `created_at` (seen). List: paged, `per_page` = 15 (seen). Details: adds `user_id`, `user{}`, `replies[]` (spec `[verify]`) |
| Errors | E-422a "The subject field is required.", "The message field is required." (seen); a 49-character message returned 200 (D3); 251 characters → 422 "The message field must not be greater than 250 characters." (seen, V56); a subject of 121 characters → 422 (seen, V56); a guest message without `email` → 422 expected, live 200 (possible defect D45, V56); E-401 for the list without a token (seen) |
| Contract tests | 1. `POST` → 200 with `status` "NEW" and a 26-character `id`. 2. Empty body → 422 with the keys `subject` and `message`. 3. List without a token → 401. 4. A customer's list holds only their messages (seen: 0 rows for a second customer, and `GET /messages/{id}` of another customer's message → 200 `[]`, V54) |
| SRS IDs | FR-CON-01..06, FR-ACC-10, API-17 |

### IF-18 Admin: users

| Item | Value |
| ----- | ----- |
| Operations | `GET /users?page=`, `GET /users/search?q=`, `GET /users/{userId}`, `PUT` / `PATCH /users/{userId}`, `DELETE /users/{userId}` |
| Auth | Bearer token (admin) |
| Request | As IF-02 for writes; an admin `PATCH` accepts `enabled` (false → login 403, V09) and `failed_login_attempts` (0 → unlocks, V08) |
| Response | List and search: paged, `per_page` = 15; each user has `id`, names, `email`, `enabled`, `role`, `failed_login_attempts` (seen). `DELETE`: 204 (seen) |
| Errors | E-403 for a customer token on the list (seen); E-401 no token `[verify]`; 409 "Seems like this customer is used elsewhere." for a user who wrote a message reply (seen, V61); `DELETE` with a customer token → 403 (seen, V49) |
| Contract tests | 1. Customer token → 403 on list and search. 2. Admin list rows have `role` and `enabled`. 3. No user object has a `password` key. 4. Admin deletes a throwaway user → 204, then search does not find it |
| SRS IDs | FR-ADM-06, FR-ADM-10, FR-AUTH-11, FR-AUTH-16, API-05, API-15, API-20, NFR-04 |

### IF-19 Admin: brands, categories, products

| Item | Value |
| ----- | ----- |
| Operations | `POST`, `PUT`, `PATCH`, `DELETE` on `/brands/{brandId}`, `/categories/{categoryId}`, `/products/{productId}`; `GET /images`; brand and category search: the admin UI sends `QUERY /brands/search` (seen, `verify-ui-output.txt`); the spec also lists the `GET` forms |
| Auth | `DELETE`: token in the spec. `POST`, `PUT`, `PATCH`: **no token in the spec** (D20). Live: `POST` and `PUT` of brands and categories work with no token (possible defect D44, V62); product writes with no token reach validation (empty body → 422, unknown ID → 404, not 401); creating a product with no token was not executed |
| Request | Brand: `name`, `slug`. Category: `name`, `slug`, `parent_id` (nullable). Product: `name`, `description`, `price`, `category_id`, `brand_id`, `product_image_id`, `is_location_offer`, `is_rental`, `co2_rating`; the admin form also has Stock `[verify: field name]` |
| Response | `POST` brand and category: 201 (seen, V62); `POST` product: 200 (spec, not executed `[verify]`); `PUT` brand and category: 200 (seen, V62); `DELETE` brand and category with the admin token: 204 (seen, V61); `DELETE` product (spec `[verify]`) |
| Errors | 409 "A brand already exists with this slug." (seen, V59); `DELETE` without a token → 401 `{"message":"Unauthorized"}`, with a customer token → 403 `{"message":"Forbidden"}` (seen, V61); 422 for an empty product body (seen, V62); 409 "entity is used elsewhere" when a brand or category still has products (spec; not executed because it would need a shared record `[verify]`) |
| Contract tests | Only on records the test creates. 1. Create a brand with no token → 401, with a customer token → 403, with the admin token → 201 (API-22); live: no token → 201 (possible defect D44, V62). 2. Duplicate slug → 409. 3. Delete with a customer token → 403; with the admin token → 204. 4. Empty body → 422 with the keys `name` and `slug` |
| SRS IDs | FR-ADM-03, FR-ADM-04, FR-ADM-09, API-20, API-22 |

### IF-20 Admin: orders, message handling, reports

| Item | Value |
| ----- | ----- |
| Operations | `PUT /invoices/{invoiceId}/status`, order search (the admin UI sends `QUERY /invoices/search`, seen in `verify-ui-output.txt`; the spec also lists the `GET` form), `POST /messages/{messageId}/reply`, `PUT /messages/{messageId}/status`, `GET /reports/*` (7 reports) |
| Auth | Bearer token; admin role expected (API-22). Live: a customer token is accepted for an order status change, a message status change and a message reply (possible defects D40 and D43, V52, V54); reports refuse a customer with 403 (seen) |
| Request | Order status: `status` (AWAITING_FULFILLMENT, ON_HOLD, AWAITING_SHIPMENT, SHIPPED, COMPLETED), `status_message` (5 to 50 characters, nullable). Message status: `status` (NEW, ON_HOLD, IN_PROGRESS, RESOLVED). Reply: `message`. Reports: `years` or `year` |
| Response 200 | Status changes: 200 (seen, V52); body `{"success": true}` (spec `[verify]`). `GET /reports/total-sales-of-years`: array of `{year, total}` (seen) |
| Errors | E-403 for a customer on reports (seen); order status change with no token → 401 (seen, V52); a status outside the list → 422 "The selected status is invalid." (seen, V52); a status message of 4 or 51 characters → 422 "The status message field must be between 5 and 50 characters." (seen, V52) |
| Contract tests | 1. Customer token on each report → 403. 2. Customer token on order status change → 403 expected; live 200 and the status changes (possible defect D40, V52). 3. Admin sets a listed status on the test's own order → 200 and `GET /invoices/{id}` shows it. 4. A status outside the list → 422. 5. Customer token on `PUT /messages/{id}/status` and `POST /messages/{id}/reply` of another customer's message → 403 (API-22); live 200 and 201 (possible defect D43, V54) |
| SRS IDs | FR-ADM-02, FR-ADM-05, FR-ADM-07, FR-ADM-08, API-05, API-22 |

### IF-21 Browser storage

| Item | Value |
| ----- | ----- |
| Parts | The SPA and the browser's `localStorage` and `sessionStorage` |
| Data | `localStorage["auth-token"]`: the JWT (seen, 395 characters). `sessionStorage["cart_id"]`: cart ULID; `sessionStorage["cart_quantity"]`: badge count (seen) |
| Behaviour | The token is written after login and removed at sign-out (seen, V15). The cart keys are written at the first "Add to cart"; they survive a reload and a login; a new tab starts without them (seen). After an order the app deletes the cart and both keys are gone (FR-CHK-11, V42). A cart put in from outside needs **both** keys: with `cart_id` alone the cart page shows the lines, but the badge is missing on every other page until the cart page has been opened; with `cart_id` and `cart_quantity` the badge is right from the first page (seen, `design-checks-output.txt` E2) |
| Errors | A token older than 300 seconds in storage: on the next page load the app calls `GET /users/refresh` and continues; with no page load, "Confirm" gets 401 and the page shows no error (seen, V14; possible defect D50). A `cart_id` that no longer exists on the server: the cart page shows only the 4 step circles, no text and no button (seen, V34; SRS gap D8) |
| Contract tests | 1. After login the key `auth-token` exists and its value has 3 dot-separated parts. 2. After sign-out the key is gone. 3. After "Add to cart", `cart_id` is 26 characters and `GET /carts/{cart_id}` returns the product. 4. The app accepts `cart_id` and `cart_quantity` placed in `sessionStorage` before it loads, and a token placed in `localStorage` (seen, V66 and `design-checks-output.txt` E2; seams S3 and S4) |
| SRS IDs | FR-AUTH-08, FR-AUTH-12, FR-AUTH-17, FR-CART-07, FR-CHK-11 |

### IF-22 Guest checkout

| Item | Value |
| ----- | ----- |
| Operation | `POST /invoices/guest` |
| Auth | None (spec) |
| Request | As IF-14, plus `guest_email`, `guest_first_name`, `guest_last_name` (spec) |
| Response | 201 with `user_id` null, when the address is the answer of IF-12 (seen, V46) |
| Errors | 422 "The guest email field is required." (seen, V46); the invoice then answers 401 to a guest and 404 to a customer on `GET /invoices/{id}` (seen, V46) |
| Contract tests | 1. A valid request → 201 with `user_id` null (seen, V46). 2. No customer's `GET /invoices` lists the invoice (seen for the customers checked, V46). 3. Missing `guest_email` → 422 (seen, V46) |
| SRS IDs | API-21 |

## 4. P1 requirements that are screen rules

These 6 P1 requirements describe what a screen does, not a message between two parts. Each one still rests on an interface, named here so that no P1 requirement is left without one.

| SRS ID | Rule | Rests on | What a contract test adds |
| ----- | ----- | ----- | ----- |
| FR-AUTH-02 | The registration form refuses to send with an empty required field | IF-02 | The form requires 12 fields; the API requires 4 (IF-02 test 2), so the other 8 are screen rules only (D19) |
| FR-AUTH-14 | Guests are sent to `/auth/login` from account pages | IF-21 (no `auth-token` in storage), IF-03 | The redirect is a screen rule only; IF-03 test 7 proves the API itself refuses the data (401) |
| FR-ADM-01 | Only an admin opens admin pages | IF-21, IF-03 (`role`), IF-18 | A customer who opens an admin page ends on `/auth/login` and stays signed in (V58); IF-18 test 1 proves a customer token gets 403 even if the screen rule is bypassed |
| FR-CHK-01 | A guest signs in at step 2 | IF-01, IF-21 | The cart key stays in `sessionStorage` after login (IF-21, seen) |
| FR-CHK-02 | A signed-in customer passes step 2 | IF-03 (`GET /users/me` supplies the name shown) | `first_name` and `last_name` exist in the `me` answer |
| FR-CHK-03 | The billing address is required | IF-14 | Street, city and country are required by the API (422); postal code and state are not: the order is accepted without them (possible defect D34, V39). City and state must be the answer of IF-12 (D33, V38); the house number is a screen-only field |

## 5. Questions of v1.0 and their answers

| # | Question | Interface | Answer from task A7 |
| - | ----- | ----- | ----- |
| I1 | Does `PUT /users/{userId}` need `password` in the body, as the spec says? | IF-05 | No: 200 without it (V48) |
| I2 | What are the status and body of change-password answers? | IF-05 | 200, 400 and 422 as listed in IF-05 (V16, V17) |
| I3 | What does `POST /carts/{id}` return for an unknown cart? | IF-10 | 404 `{"message":"Cart not found"}` (V33) |
| I4 | Which card, bank and gift-card formats does the payment check accept? | IF-13 | Listed in IF-13 test 4 (V44) |
| I5 | Why did the PDF status call return 400? | IF-15 | The PDF had not been started: `NOT_INITIATED` (V47) |
| I6 | Do `POST`, `PUT` and `PATCH` on brands, categories and products need a token, and which role? | IF-19 | Live: brands and categories are written with no token (possible defect D44, V62). Creating a product with no token was not executed |
| I7 | Does a customer token change an order's or a message's status? | IF-20 | Live: yes, both, and it can reply (possible defects D40, D43; V52, V54) |
| I8 | Does the app accept an injected `cart_id`, and what does it do with a stale one? | IF-21 | Yes, with both keys (V66, `design-checks-output.txt` E2); a stale one shows an empty cart page (V34) |
| I9 | Does guest checkout work? | IF-22 | Yes: 201 with `user_id` null (V46) |

## 6. What is still not checked

| Tag | Interface | Why it stays |
| ----- | ----- | ----- |
| 400 "Invalid or expired token" on login | IF-01 | In the spec only; no way to produce it was found |
| Length limits of the registration fields other than first name | IF-02 | SRS question Q45; needs 9 more throwaway users |
| 415 for `QUERY` with a wrong content type | IF-06 | Not executed |
| Unknown `by_category_slug` | IF-09 | Not executed |
| 422 for a missing lookup parameter | IF-12 | Not executed |
| Fields of a message details answer | IF-17 | Spec only for `user{}` and `replies[]` |
| List of users with no token | IF-18 | Not executed |
| Product create and delete, the Stock field name, 409 for a brand that still has products | IF-19 | Would put a product into the shared catalog or need a shared record (A7, section 3) |
| Body of a status change answer | IF-20 | The status code was read, the body was not kept |
