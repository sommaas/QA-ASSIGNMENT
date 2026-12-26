# Toolshop — Interfaces and integration points v1.0

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First version: 22 interfaces with request, response, auth, errors, contract tests and SRS IDs; a table for the 5 P1 screen rules | Task A6, `docs/prompts/06-interfaces.md` |

## 1. How to read this document

An interface is a place where two parts exchange data in an agreed form. A **contract test** checks the form (status, fields, types, error shape), not the business result.

- **Request** and **Response** list only fields that are in `docs/evidence/openapi.json` or in a live answer.
- **Seen** means observed live on 2026-12-26 (`api-probe-run2.txt`, `ui-dump-*.txt`). **Spec** means taken from the spec and not yet observed; these carry `[verify]`.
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

## 2. Overview

| ID | Interface | Between | Auth | SRS IDs |
| ----- | ----- | ----- | ----- | ----- |
| IF-01 | Login | UI / client → API | None | FR-AUTH-08..11, FR-AUTH-15, FR-AUTH-16, API-01, API-02 |
| IF-02 | Register | UI / client → API | None | FR-AUTH-01..07, API-03 |
| IF-03 | Session: current user, refresh, logout | UI / client → API | Token | FR-AUTH-12, FR-AUTH-17, FR-ACC-02, API-04, API-06, API-07, NFR-05 |
| IF-04 | Forgot password | UI → API | None | FR-AUTH-13, NFR-07 |
| IF-05 | Profile update and password change | UI → API | Token (owner) | FR-ACC-03, FR-ACC-04, FR-ACC-05, API-15 |
| IF-06 | Product list | UI / client → API | None | FR-CAT-01, FR-CAT-02, FR-CAT-06..11, FR-CAT-14, FR-CAT-15, API-08, API-09, NFR-01 |
| IF-07 | Product search | UI / client → API | None | FR-CAT-03..05, API-09 |
| IF-08 | Product details and related products | UI / client → API | None | FR-PROD-01, FR-PROD-03, FR-PROD-04, FR-PROD-07, API-10 |
| IF-09 | Category tree and brands | UI → API | None | FR-CAT-08, FR-CAT-09, FR-CAT-12 |
| IF-10 | Cart: create and add | UI / client → API | None | FR-CART-01, FR-CART-02, API-11, API-12 |
| IF-11 | Cart: read, change, remove, delete | UI / client → API | None | FR-CART-03..07, API-11, API-12 |
| IF-12 | Postcode lookup | UI → API → provider | None | FR-CHK-04 |
| IF-13 | Payment check | UI → API → payment endpoint | None | FR-CHK-05..08, API-19 |
| IF-14 | Place order | UI / client → API | Token | FR-CHK-09..11, API-13 |
| IF-15 | Invoices: list, details, PDF | UI / client → API | Token (owner or admin) | FR-ACC-07..09, API-14, NFR-06 |
| IF-16 | Favourites | UI / client → API | Token (owner) | FR-PROD-05, FR-PROD-06, FR-ACC-06, API-16, NFR-06 |
| IF-17 | Contact messages | UI / client → API | None to send; token to read | FR-CON-01..06, FR-ACC-10, API-17 |
| IF-18 | Admin: users | Admin UI → API | Token (admin) | FR-ADM-06, FR-ADM-10, API-05, API-20 |
| IF-19 | Admin: brands, categories, products | Admin UI → API | See IF-19 | FR-ADM-03, FR-ADM-04, FR-ADM-09, API-20, API-22 |
| IF-20 | Admin: orders, message handling, reports | Admin UI → API | Token (admin) | FR-ADM-02, FR-ADM-05, FR-ADM-07, FR-ADM-08, API-05, API-22 |
| IF-21 | Browser storage | SPA ↔ browser | — | FR-AUTH-08, FR-AUTH-12, FR-CART-07 |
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
| Errors | 401 `{"error":"Unauthorized"}` unknown user or wrong password (seen); 401 `{"error":"Invalid login request"}` empty body (seen); 403 account disabled (spec `[verify]`); 423 account locked (spec `[verify]`); 400 "Invalid or expired token" (spec, meaning unclear `[verify]`) |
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
| Errors | E-401 with no token, a malformed token, the token used before a refresh, or a token after logout (all seen); 500 on refresh seen twice from the UI (D12) |
| Contract tests | 1. `me` for a customer has no `role` key; for an admin `role` = "admin". 2. After `refresh`, the new token returns 200 on `me` and the old token returns 401. 3. After `logout`, the token returns 401. 4. A token older than 300 seconds returns 401 `[verify]` |
| SRS IDs | FR-AUTH-12, FR-AUTH-17, FR-ACC-02, API-04, API-06, API-07, NFR-05 |

### IF-04 Forgot password

| Item | Value |
| ----- | ----- |
| Operation | `POST /users/forgot-password` |
| Auth | None |
| Request | `email` (string) |
| Response 200 | `{"success": true}` (spec `[verify]`). The spec states the call sets the password to a fixed value (D15) |
| Errors | 422 "The selected email is invalid." for an unknown email (seen in the UI) |
| Contract tests | Only with an unknown email or a throwaway account (SRS 2.3). 1. Unknown email → status and body recorded. 2. Throwaway account → status and body recorded, and compared with 1 for NFR-07. 3. Whether the old password still works afterwards `[verify]` |
| SRS IDs | FR-AUTH-13, NFR-07 |

### IF-05 Profile update and password change

| Item | Value |
| ----- | ----- |
| Operations | `PUT /users/{userId}` (also `PATCH`), `POST /users/change-password` |
| Auth | Bearer token of the owner |
| Request | `PUT`: `first_name`, `last_name`, `email`, `phone`, `dob`, `address{}`; the spec also lists `password` as required `[verify: the UI update returned 200; whether it sent a password is not known]`. `change-password`: `current_password`, `new_password`, `new_password_confirmation` |
| Response 200 | `{"success": true}` (spec `[verify]`) |
| Errors | E-401 without a token; 403 or 404 for another user's ID `[verify]`; 409 duplicate email (spec `[verify]`); 422 validation (spec `[verify]`); wrong current password → the UI shows "Your current password does not matches with the password." (status `[verify]`) |
| Contract tests | 1. Owner update → 200 and `GET /users/me` shows the new value. 2. Another user's ID → 403 or 404 and the record is unchanged. 3. No token → 401. 4. Change password with a wrong current password → 4xx, old password still logs in (throwaway account only) |
| SRS IDs | FR-ACC-03, FR-ACC-04, FR-ACC-05, API-15, NFR-06 |

### IF-06 Product list

| Item | Value |
| ----- | ----- |
| Operations | `GET /products` (query string) and `QUERY /products` (JSON body; this is what the UI uses) |
| Auth | None |
| Request | `page` (integer; the UI sends `"0"` for the first page), `sort` (`name,asc`, `name,desc`, `price,asc`, `price,desc`; the UI also sends `co2_rating,asc` and `co2_rating,desc`), `between` (`price,<min>,<max>`), `by_category` (ID), `by_brand` (ID), `is_rental` (`true` or `false`); the UI also sends `eco_friendly` (not in the spec) |
| Response 200 | `current_page`, `data[]`, `from`, `to`, `per_page` = 9, `total`, `last_page`. Each product: `id`, `name`, `description`, `price` (number), `is_location_offer`, `is_rental`, `co2_rating`, `in_stock`, `is_eco_friendly`, `product_image{id, by_name, by_url, source_name, source_url, file_name, title}`, `category{id, name, slug}`, `brand{id, name}` (seen) |
| Errors | A page beyond the last → 200 with `data: []`, `from: null`, `to: null` (seen); 415 for `QUERY` with a wrong content type (spec `[verify]`) |
| Contract tests | 1. The 7 paging keys exist with number types; `data.length` ≤ `per_page`. 2. `last_page` = ceil(`total` / `per_page`). 3. Every product has the 12 keys; `price` is a number, `in_stock` a boolean. 4. `GET` and `QUERY` with the same filters return the same `total`. 5. `between=price,1,10` → every `price` is within 1 and 10 |
| SRS IDs | FR-CAT-01, FR-CAT-02, FR-CAT-06..11, FR-CAT-14, FR-CAT-15, API-08, API-09, NFR-01 |

### IF-07 Product search

| Item | Value |
| ----- | ----- |
| Operations | `GET /products/search?q=` and `QUERY /products/search` |
| Auth | None |
| Request | `q` (string, required), `page` (integer) |
| Response 200 | Same paged shape as IF-06 (seen) |
| Errors | No match or empty `q` → 200 with `total` 0 (seen) |
| Contract tests | 1. Paged shape as IF-06. 2. Every returned `name` contains `q` in any letter case. 3. `q=zzzznotfound` → `total` 0 and `data: []`. 4. Missing `q` → status recorded `[verify]` |
| SRS IDs | FR-CAT-03, FR-CAT-04, FR-CAT-05, API-09 |

### IF-08 Product details and related products

| Item | Value |
| ----- | ----- |
| Operations | `GET /products/{productId}`, `GET /products/{productId}/related` |
| Auth | None |
| Request | Path `productId` (ULID) |
| Response 200 | Details: the 12 product keys of IF-06 plus `specs[]{id, product_id, spec_name, spec_value, spec_unit}` (seen). Related: an array of products (seen) |
| Errors | E-404 for an unknown ID (seen) |
| Contract tests | 1. `id` equals the requested ID. 2. `specs` is an array; each has `spec_name` and `spec_value`. 3. Unknown ID → 404 with the key `message`. 4. Related returns an array that does not contain the product itself `[verify]` |
| SRS IDs | FR-PROD-01, FR-PROD-03, FR-PROD-04, FR-PROD-07, API-10 |

### IF-09 Category tree and brands

| Item | Value |
| ----- | ----- |
| Operations | `GET /categories/tree` (optional `by_category_slug`), `GET /categories`, `GET /brands` |
| Auth | None |
| Request | No body |
| Response 200 | Tree: array of `{id, name, slug, parent_id: null, sub_categories[]{id, name, slug, parent_id, sub_categories: []}}` (seen: 3 roots). Flat categories: array of `{id, name, slug, parent_id}` (seen: 19). Brands: array of `{id, name, slug}` (seen: 2) |
| Errors | — |
| Contract tests | 1. Every root has `parent_id` null. 2. Every child's `parent_id` equals its root's `id`. 3. Every `id` in the tree appears once in the flat list. 4. Every brand has a non-empty `slug` |
| SRS IDs | FR-CAT-08, FR-CAT-09, FR-CAT-12 |

### IF-10 Cart: create and add

| Item | Value |
| ----- | ----- |
| Operations | `POST /carts`, `POST /carts/{id}` |
| Auth | None (seen) |
| Request | Create: no body. Add: `product_id` (string, required), `quantity` (integer, required) |
| Response | Create: 201 `{"id":"<ULID>"}` (seen). Add: 200 `{"result":"item added or updated"}` (seen) |
| Errors | E-422b: "The quantity field is required.", "The selected product id is invalid." (seen); E-404 unknown cart (seen for `GET`; `[verify]` for `POST`); out-of-stock product `[verify]` |
| Contract tests | 1. Create → 201 and a 26-character `id`. 2. Add → 200 with the key `result`. 3. A 422 body has `message` (string) and `errors` (object of arrays). 4. Adding the same product twice leaves one item whose quantity is the sum |
| SRS IDs | FR-CART-01, FR-CART-02, API-11, API-12 |

### IF-11 Cart: read, change, remove, delete

| Item | Value |
| ----- | ----- |
| Operations | `GET /carts/{cartId}`, `PUT /carts/{cartId}/product/quantity`, `DELETE /carts/{cartId}/product/{productId}`, `DELETE /carts/{cartId}` |
| Auth | None (seen) |
| Request | `PUT`: `product_id`, `quantity` (integer ≥ 1) |
| Response | `GET` 200: `id`, `additional_discount_percentage`, `lat`, `lng`, `cart_items[]{id, quantity, discount_percentage, cart_id, product_id, product{}}` (seen). `PUT` 200 `{"result":"item added or updated"}` (seen; the spec says `success`). Both `DELETE`: 204 with no body (seen) |
| Errors | E-422b "The quantity field must be at least 1." for 0 and −1 (seen); E-404 unknown or deleted cart (seen); quantity 100, decimal, text `[verify]` |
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
| Contract tests | 1. 200 body has the 6 string keys. 2. `country`, `postcode` and `house_number` echo the request. 3. Missing `country` → 422 `[verify]`. Never assert on `street`, `city` or `state` values |
| SRS IDs | FR-CHK-04 |

### IF-13 Payment check

| Item | Value |
| ----- | ----- |
| Operation | `POST /payment/check` |
| Auth | None |
| Request | `payment_method`: `bank-transfer`, `cash-on-delivery`, `credit-card`, `buy-now-pay-later` or `gift-card`. `payment_details` by method: bank `{bank_name, account_name, account_number}`; card `{credit_card_number, expiration_date, cvv, card_holder_name}`; pay later `{monthly_installments}`; gift card `{gift_card_number, validation_code}`; cash `{}` |
| Response 200 | `{"message":"Payment was successful"}` (seen) |
| Errors | E-422b with keys such as `payment_details.credit_card_number`, `payment_details.expiration_date` ("must be a date after today"), `payment_details.cvv` (seen). An empty body returned 200 (D4) |
| Contract tests | 1. Cash on delivery with `{}` → 200 with the key `message`. 2. Invalid card → 422 with `errors` keyed by `payment_details.<field>`. 3. Empty body and unknown method → status recorded `[verify]`. 4. Accepted card formats `[verify]` |
| SRS IDs | FR-CHK-05, FR-CHK-06, FR-CHK-07, FR-CHK-08, API-19 |

### IF-14 Place order

| Item | Value |
| ----- | ----- |
| Operation | `POST /invoices` |
| Auth | Bearer token (customer) |
| Request | Required: `cart_id`, `billing_street`, `billing_city`, `billing_state`, `billing_country`, `billing_postal_code`, `payment_method`, `payment_details` (as IF-13) |
| Response 201 | `id`, `invoice_number` ("INV-2026000009"), `invoice_date`, `user_id`, the 5 billing fields, `subtotal`, `total`, `additional_discount_percentage`, `additional_discount_amount`, `eco_discount_percentage`, `eco_discount_amount`, `created_at` (seen in the browser; the spec says 200) |
| Errors | 401 no token `[verify]`; 422 validation (seen once, cause unknown, D12); unknown or empty cart `[verify]` |
| Contract tests | 1. 201 with `invoice_number` matching `INV-\d{10}`. 2. `user_id` equals the caller's ID. 3. `total` is a number with at most 2 decimals and equals `subtotal` when the discount amounts are 0. 4. No token → 401. 5. Each required field missing in turn → 4xx `[verify]` |
| SRS IDs | FR-CHK-09, FR-CHK-10, FR-CHK-11, API-13 |

### IF-15 Invoices: list, details, PDF

| Item | Value |
| ----- | ----- |
| Operations | `GET /invoices?page=`, `GET /invoices/{invoiceId}`, `GET /invoices/{invoice_number}/download-pdf-status`, `GET /invoices/{invoice_number}/download-pdf` |
| Auth | Bearer token. A customer gets own invoices; an admin gets all (seen) |
| Request | `page` (integer); the admin UI also sends `in=status,AWAITING_FULFILLMENT` |
| Response 200 | List: paged shape with `per_page` = 15 (seen). Details: `id`, `invoice_number`, `invoice_date`, `status`, `status_message`, `subtotal`, `total`, discount fields, 5 billing fields, `user_id`, `created_at`, `invoicelines[]{id, invoice_id, product_id, unit_price, quantity, discount_percentage, discounted_price, product{}}`, `payment{payment_method, payment_details}` (seen) |
| Errors | E-401 no token (seen); another customer's invoice → 403 or 404 `[verify]`; PDF status → 400 (seen, reason unknown `[verify]`) |
| Contract tests | 1. Every row of a customer's list has `user_id` = the caller. 2. Details: Σ (`quantity` × `unit_price`) = `subtotal`. 3. `status` is one of the 5 order states. 4. Cross-user read → 403 or 404 with no invoice fields |
| SRS IDs | FR-ACC-07, FR-ACC-08, FR-ACC-09, API-14, NFR-06 |

### IF-16 Favourites

| Item | Value |
| ----- | ----- |
| Operations | `GET /favorites`, `POST /favorites`, `GET /favorites/{favoriteId}`, `DELETE /favorites/{favoriteId}` |
| Auth | Bearer token (customer) |
| Request | `POST`: `product_id` |
| Response | `POST` 201 `{product_id, user_id, id}` (seen; the spec says 200). `GET` 200: array of `{id, user_id, product_id, product{}}` (seen). `DELETE` 204 (seen) |
| Errors | E-401 no token (seen); 409 `{"message":"Duplicate Entry"}` (seen); unknown product `[verify]`; another customer's favourite `[verify]` |
| Contract tests | 1. `POST` → 201 with `user_id` = the caller. 2. Same product again → 409 with the key `message`. 3. `GET` returns an array, each item with a nested `product`. 4. `DELETE` → 204, then the ID is not in the list |
| SRS IDs | FR-PROD-05, FR-PROD-06, FR-ACC-06, API-16, NFR-06 |

### IF-17 Contact messages

| Item | Value |
| ----- | ----- |
| Operations | `POST /messages`, `POST /messages/{messageId}/attach-file` (multipart), `GET /messages?page=`, `GET /messages/{messageId}` |
| Auth | None to send (a token is used when present); token to read |
| Request | `POST`: `subject` (≤ 120, required), `message` (≤ 250, required), `name` (≤ 120), `email` (≤ 256, "required when not authenticated" in the spec). Attach: form field `file` |
| Response 200 | `POST`: `id`, `name`, `email`, `subject`, `message`, `status` = "NEW", `created_at` (seen). List: paged, `per_page` = 15 (seen). Details: adds `user_id`, `user{}`, `replies[]` (spec `[verify]`) |
| Errors | E-422a "The subject field is required.", "The message field is required." (seen); a 49-character message returned 200 (D3); 251 characters `[verify]`; E-401 for the list without a token (seen) |
| Contract tests | 1. `POST` → 200 with `status` "NEW" and a 26-character `id`. 2. Empty body → 422 with the keys `subject` and `message`. 3. List without a token → 401. 4. A customer's list holds only their messages `[verify]` |
| SRS IDs | FR-CON-01..06, FR-ACC-10, API-17 |

### IF-18 Admin: users

| Item | Value |
| ----- | ----- |
| Operations | `GET /users?page=`, `GET /users/search?q=`, `GET /users/{userId}`, `PUT` / `PATCH /users/{userId}`, `DELETE /users/{userId}` |
| Auth | Bearer token (admin) |
| Request | As IF-02 for writes; the admin form adds `enabled` and `failed_login_attempts` `[verify: field names]` |
| Response | List and search: paged, `per_page` = 15; each user has `id`, names, `email`, `enabled`, `role`, `failed_login_attempts` (seen). `DELETE`: 204 (seen) |
| Errors | E-403 for a customer token on the list (seen); E-401 no token `[verify]`; 409 when the user is still used, for example has invoices (spec `[verify]`) |
| Contract tests | 1. Customer token → 403 on list and search. 2. Admin list rows have `role` and `enabled`. 3. No user object has a `password` key. 4. Admin deletes a throwaway user → 204, then search does not find it |
| SRS IDs | FR-ADM-06, FR-ADM-10, API-05, API-15, API-20, NFR-04 |

### IF-19 Admin: brands, categories, products

| Item | Value |
| ----- | ----- |
| Operations | `POST`, `PUT`, `PATCH`, `DELETE` on `/brands/{brandId}`, `/categories/{categoryId}`, `/products/{productId}`; `GET /images`; `GET /brands/search`, `GET /categories/search` |
| Auth | `DELETE`: token in the spec. `POST`, `PUT`, `PATCH`: **no token in the spec** (D20) `[verify]` |
| Request | Brand: `name`, `slug`. Category: `name`, `slug`, `parent_id` (nullable). Product: `name`, `description`, `price`, `category_id`, `brand_id`, `product_image_id`, `is_location_offer`, `is_rental`, `co2_rating`; the admin form also has Stock `[verify: field name]` |
| Response | `POST` brand and category: 201 with the record (spec `[verify]`); `POST` product: 200 (spec `[verify]`); `PUT`: 200 `{"success": true}` (spec `[verify]`); `DELETE`: 204 (spec `[verify]`) |
| Errors | 409 duplicate slug; 409 "entity is used elsewhere" on delete; 422 validation; E-401 delete without a token (all spec `[verify]`) |
| Contract tests | Only on records the test creates. 1. Create without a token, with a customer token and with an admin token → statuses recorded against API-22. 2. Duplicate slug → 409. 3. Delete with a customer token → 403; with the admin token → 204. 4. Empty body → 422 with the keys `name` and `slug` |
| SRS IDs | FR-ADM-03, FR-ADM-04, FR-ADM-09, API-20, API-22 |

### IF-20 Admin: orders, message handling, reports

| Item | Value |
| ----- | ----- |
| Operations | `PUT /invoices/{invoiceId}/status`, `GET /invoices/search`, `POST /messages/{messageId}/reply`, `PUT /messages/{messageId}/status`, `GET /reports/*` (7 reports) |
| Auth | Bearer token; admin role expected `[verify]` (the spec asks for a token only) |
| Request | Order status: `status` (AWAITING_FULFILLMENT, ON_HOLD, AWAITING_SHIPMENT, SHIPPED, COMPLETED), `status_message` (5 to 50 characters, nullable). Message status: `status` (NEW, ON_HOLD, IN_PROGRESS, RESOLVED). Reply: `message`. Reports: `years` or `year` |
| Response 200 | Status changes: `{"success": true}` (spec `[verify]`). `GET /reports/total-sales-of-years`: array of `{year, total}` (seen) |
| Errors | E-403 for a customer on reports (seen); E-401 no token `[verify]`; 422 for a status outside the list `[verify]` |
| Contract tests | 1. Customer token on each report → 403. 2. Customer token on order status change → 403 `[verify]`. 3. Admin sets a listed status on the test's own order → 200 and `GET /invoices/{id}` shows it. 4. A status outside the list → 422 |
| SRS IDs | FR-ADM-02, FR-ADM-05, FR-ADM-07, FR-ADM-08, API-05, API-22 |

### IF-21 Browser storage

| Item | Value |
| ----- | ----- |
| Parts | The SPA and the browser's `localStorage` and `sessionStorage` |
| Data | `localStorage["auth-token"]`: the JWT (seen, 395 characters). `sessionStorage["cart_id"]`: cart ULID; `sessionStorage["cart_quantity"]`: badge count (seen) |
| Behaviour | The token is written after login and removed at sign-out `[verify: removal]`. The cart keys are written at the first "Add to cart"; they survive a reload and a login; a new tab starts without them (seen) |
| Errors | A token that is no longer valid in storage: the UI behaviour is FR-AUTH-17 `[verify]`. A `cart_id` that no longer exists on the server `[verify]` |
| Contract tests | 1. After login the key `auth-token` exists and its value has 3 dot-separated parts. 2. After sign-out the key is gone. 3. After "Add to cart", `cart_id` is 26 characters and `GET /carts/{cart_id}` returns the product. 4. The app accepts a `cart_id` placed in `sessionStorage` before it loads `[verify]` (seam S4) |
| SRS IDs | FR-AUTH-08, FR-AUTH-12, FR-AUTH-17, FR-CART-07 |

### IF-22 Guest checkout

| Item | Value |
| ----- | ----- |
| Operation | `POST /invoices/guest` |
| Auth | None (spec) |
| Request | As IF-14, plus `guest_email`, `guest_first_name`, `guest_last_name` (spec) |
| Response | 200 (spec `[verify]`) |
| Errors | 422 (spec `[verify]`) |
| Contract tests | 1. A valid request → status and body recorded against API-21 `[verify]`. 2. If an invoice is created, no customer's `GET /invoices` lists it. 3. Missing `guest_email` → 422 `[verify]` |
| SRS IDs | API-21 |

## 4. P1 requirements that are screen rules

These 5 P1 requirements describe what a screen does, not a message between two parts. Each one still rests on an interface, named here so that no P1 requirement is left without one.

| SRS ID | Rule | Rests on | What a contract test adds |
| ----- | ----- | ----- | ----- |
| FR-AUTH-14 | Guests are sent to `/auth/login` from account pages | IF-21 (no `auth-token` in storage), IF-03 | The redirect is a screen rule only; IF-03 test 1 proves the API itself refuses the data (401) |
| FR-ADM-01 | Only an admin opens admin pages | IF-21, IF-03 (`role`), IF-18 | IF-18 test 1 proves a customer token gets 403 even if the screen rule is bypassed |
| FR-CHK-01 | A guest signs in at step 2 | IF-01, IF-21 | The cart key stays in `sessionStorage` after login (IF-21, seen) |
| FR-CHK-02 | A signed-in customer passes step 2 | IF-03 (`GET /users/me` supplies the name shown) | `first_name` and `last_name` exist in the `me` answer |
| FR-CHK-03 | The billing address is required | IF-14 | The 5 billing fields are required by the API too `[verify]`; the house number is a screen-only field |

## 5. Open questions for this document

| # | Question | Interface |
| - | ----- | ----- |
| I1 | Does `PUT /users/{userId}` need `password` in the body, as the spec says? | IF-05 |
| I2 | What are the status and body of change-password answers? | IF-05 |
| I3 | What does `POST /carts/{id}` return for an unknown cart? | IF-10 |
| I4 | Which card, bank and gift-card formats does the payment check accept? | IF-13 |
| I5 | Why did the PDF status call return 400? | IF-15 |
| I6 | Do `POST`, `PUT` and `PATCH` on brands, categories and products need a token, and which role? | IF-19 |
| I7 | Does a customer token change an order's or a message's status? | IF-20 |
| I8 | Does the app accept an injected `cart_id`, and what does it do with a stale one? | IF-21 |
| I9 | Does guest checkout work? | IF-22 |
