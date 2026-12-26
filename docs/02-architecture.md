# Toolshop — System architecture for testing v1.0

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First version: context, containers, all endpoints, auth flow, test seams, testability risks | Task A4, `docs/prompts/04-architecture.md` |

## 1. Purpose and sources

This document describes the system as a tester needs to see it: what talks to what, which endpoints exist, how a session works, where a test can observe or control the system, and what makes it hard to test.

It is a black-box view. Every box and arrow comes from one of these sources:

| Source | Used for |
| ----- | ----- |
| `docs/evidence/openapi.json` (88 operations) | Endpoints, methods, auth flags, status codes |
| `docs/evidence/ui-dump-*.txt` | Which API calls each screen makes |
| `docs/evidence/api-probe-run2.txt` | Real status codes and bodies |
| `docs/evidence/storage-check-output.txt` | Where the browser keeps the session and the cart |

Anything that could not be observed from outside is tagged `[verify]` or `[inferred]`. **Inferred** means the component cannot be seen directly but an observed behaviour needs it; it is never tested directly.

## 2. Context diagram

Who uses the system and which outside systems it depends on.

```mermaid
flowchart LR
    guest([Guest])
    customer([Customer])
    admin([Admin])
    tests([Automated tests<br/>Playwright])

    subgraph toolshop [Toolshop]
        spa[Web UI<br/>Angular 20 SPA<br/>practicesoftwaretesting.com]
        api[REST API<br/>JSON over HTTPS, JWT<br/>api.practicesoftwaretesting.com]
        db[(Database<br/>inferred, reset on a schedule)]
    end

    cdn[Cloudflare<br/>cf_clearance cookie seen]
    google[Google sign-in<br/>out of scope]
    postcode[Postcode lookup provider<br/>inferred: spec lists 502]
    pay[Payment endpoint<br/>configurable in admin settings]
    leak[Leaked-password check<br/>inferred from the 422 message]
    mail[Email delivery<br/>inferred: forgot password]

    guest --> cdn
    customer --> cdn
    admin --> cdn
    tests --> cdn
    cdn --> spa
    cdn --> api
    spa -->|XHR, Bearer token| api
    tests -->|direct API calls| api
    api --> db
    spa -.-> google
    api -.-> postcode
    api -.-> pay
    api -.-> leak
    api -.-> mail
```

| Element | Evidence | SRS IDs |
| ----- | ----- | ----- |
| Guest, Customer, Admin | Roles seen in the UI; JWT claim `role` = `user` or `admin` | SRS 2.1, FR-AUTH-08, FR-AUTH-15, FR-ADM-01 |
| Web UI (SPA) | Footer "Angular 20.0.5"; routes change without a page load | All FR |
| REST API | OpenAPI 5.0.0; every screen's data comes from it | API-01..22 |
| Database | `[inferred]` Data persists between requests; record created 2026-12-26 11:00:17 shows a reset | SRS 2.2, Q26 |
| Cloudflare | Cookie `cf_clearance` on `.practicesoftwaretesting.com` | NFR-03, NFR-10 |
| Google sign-in | Button "Sign in with Google" on Login | Out of scope (SRS 1.2) |
| Postcode lookup provider | `GET /postcode-lookup` returns an address; the spec lists 502 for it | FR-CHK-04 |
| Payment endpoint | Admin settings field "Payment endpoint"; `POST /payment/check` | FR-CHK-07, FR-CHK-08, API-19 |
| Leaked-password check | 422 "The given password has appeared in a data leak." | FR-AUTH-04 |
| Email delivery | `[inferred]` `POST /users/forgot-password` exists; no inbox is available to confirm | FR-AUTH-13 |

## 3. Container view: screens and the API groups they use

```mermaid
flowchart TB
    subgraph browser [Browser tab]
        direction TB
        routes[Angular routes]
        ls[(localStorage<br/>auth-token)]
        ss[(sessionStorage<br/>cart_id, cart_quantity)]
    end

    subgraph apigroups [REST API resource groups]
        direction TB
        user[User<br/>14 operations]
        product[Product, Product Spec, Image<br/>17 operations]
        cat[Category, Brand<br/>18 operations]
        cart[Cart<br/>6 operations]
        invoice[Invoice, Payment, Postcode<br/>13 operations]
        fav[Favorite<br/>4 operations]
        contact[Contact<br/>6 operations]
        report[Report, Stream<br/>8 operations]
        totp[TOTP<br/>2 operations]
    end

    routes -->|/auth/*| user
    routes -->|/ , /category/* , /rentals| product
    routes -->|filters, menu| cat
    routes -->|/product/:id| product
    routes -->|/product/:id| fav
    routes -->|/checkout step 1| cart
    routes -->|/checkout steps 3 and 4| invoice
    routes -->|/account/*| user
    routes -->|/account/favorites| fav
    routes -->|/account/invoices| invoice
    routes -->|/contact , /account/messages| contact
    routes -->|/admin/*| report
    routes -->|/account/profile| totp
    routes --- ls
    routes --- ss
```

| Screen (route) | API calls seen | SRS area |
| ----- | ----- | ----- |
| Home `/` | `QUERY /products`, `QUERY /products/search`, `GET /categories/tree`, `GET /brands`, `GET /product-specs/names` | CAT |
| Category `/category/:slug`, Rentals `/rentals` | `QUERY /products`, `GET /categories/tree`, `GET /brands` | CAT |
| Product `/product/:id` | `GET /products/{id}`, `GET /products/{id}/related`, `POST /carts`, `POST /carts/{id}`, `POST /favorites` | PROD, CART |
| Checkout `/checkout` | `GET /carts/{id}`, `PUT /carts/{id}/product/quantity`, `DELETE /carts/{id}/product/{productId}`, `GET /postcode-lookup`, `POST /payment/check`, `POST /invoices` | CART, CHK |
| Login, Register, Forgot password `/auth/*` | `POST /users/login`, `POST /users/register`, `POST /users/forgot-password`, `GET /users/me` | AUTH |
| Account `/account/*` | `GET /users/me`, `PUT /users/{id}`, `POST /users/change-password`, `POST /totp/setup`, `GET /favorites`, `DELETE /favorites/{id}`, `GET /invoices?page=1`, `GET /invoices/{id}`, `GET /invoices/{number}/download-pdf-status`, `GET /messages?page=1` | ACC |
| Contact `/contact` | `POST /messages` | CON |
| Admin `/admin/*` | `GET /reports/*`, `GET /invoices?page=1`, `GET /brands`, `GET /categories`, `QUERY /products`, `GET /images`, `GET /users?page=1`, `GET /messages?page=1` | ADM |

Two facts that shape the tests:

- The UI lists products with the HTTP method **`QUERY`** and a JSON body, not `GET` with a query string. A test that waits for `GET /products?...` never sees it.
- The cart ID lives in **`sessionStorage`**, so a cart belongs to one browser tab. A new tab in the same session has no cart. Playwright's saved storage state keeps `localStorage` (the token) but not `sessionStorage` (the cart).

## 4. All endpoints

Generated from the spec by `docs/evidence/tools/endpoint-table.js`, so nothing is typed by hand. "Token needed" is what the **spec** says; section 7 lists where the spec looks wrong. "— (none)" means no requirement asks for the endpoint (see `docs/06-compliance-review.md`).

<!-- ENDPOINT-TABLE:START -->
| # | Method | Path | Tag | Token needed (spec) | Status codes (spec) | SRS IDs |
| - | ----- | ----- | ----- | ----- | ----- | ----- |
| 1 | GET | `/brands` | Brand | No | 200 404 405 | FR-CAT-09, FR-ADM-03 |
| 2 | POST | `/brands` | Brand | No | 201 404 405 409 422 | FR-ADM-03, API-22 |
| 3 | GET | `/brands/{brandId}` | Brand | No | 200 404 405 | FR-ADM-03 |
| 4 | PUT | `/brands/{brandId}` | Brand | No | 200 404 405 409 422 | FR-ADM-03, API-22 |
| 5 | DELETE | `/brands/{brandId}` | Brand | Yes | 204 401 403 404 405 409 422 | FR-ADM-03, API-20 |
| 6 | PATCH | `/brands/{brandId}` | Brand | No | 200 404 405 409 422 | FR-ADM-03, API-22 |
| 7 | GET | `/brands/search` | Brand | No | 200 404 405 | FR-ADM-03 |
| 8 | QUERY | `/brands/search` | Brand | No | 200 415 | FR-ADM-03 |
| 9 | POST | `/carts` | Cart | No | 201 404 405 422 | FR-CART-01, API-11 |
| 10 | POST | `/carts/{id}` | Cart | No | 200 404 405 422 | FR-CART-01, FR-CART-02, API-11, API-12 |
| 11 | GET | `/carts/{cartId}` | Cart | No | 200 404 405 | FR-CART-03, FR-CART-07, API-11 |
| 12 | DELETE | `/carts/{cartId}` | Cart | No | 204 401 404 405 409 422 | API-11 |
| 13 | PUT | `/carts/{cartId}/product/quantity` | Cart | No | 200 404 405 422 | FR-CART-04, FR-CART-05, API-11, API-12 |
| 14 | DELETE | `/carts/{cartId}/product/{productId}` | Cart | No | 204 401 404 405 409 422 | FR-CART-06, API-11 |
| 15 | GET | `/categories/tree` | Category | No | 200 404 405 | FR-CAT-08, FR-CAT-12 |
| 16 | QUERY | `/categories/tree` | Category | No | 200 415 | FR-CAT-08, FR-CAT-12 |
| 17 | GET | `/categories` | Category | No | 200 404 405 | FR-ADM-04, FR-ADM-09 |
| 18 | POST | `/categories` | Category | No | 201 404 405 409 422 | FR-ADM-09, API-22 |
| 19 | GET | `/categories/tree/{categoryId}` | Category | No | 200 404 405 | FR-CAT-08, FR-CAT-12 |
| 20 | GET | `/categories/search` | Category | No | 200 404 405 | FR-ADM-09 |
| 21 | QUERY | `/categories/search` | Category | No | 200 415 | FR-ADM-09 |
| 22 | PUT | `/categories/{categoryId}` | Category | No | 200 404 405 409 422 | FR-ADM-09, API-22 |
| 23 | DELETE | `/categories/{categoryId}` | Category | Yes | 204 401 404 405 409 422 | FR-ADM-09, API-20 |
| 24 | PATCH | `/categories/{categoryId}` | Category | No | 200 404 405 409 422 | FR-ADM-09, API-22 |
| 25 | GET | `/messages` | Contact | Yes | 200 401 404 405 | FR-ACC-10, FR-ADM-07, API-17 |
| 26 | POST | `/messages` | Contact | No | 200 404 405 | FR-CON-01..05, API-17 |
| 27 | POST | `/messages/{messageId}/attach-file` | Contact | No | 200 404 405 | FR-CON-06 |
| 28 | GET | `/messages/{messageId}` | Contact | Yes | 200 401 404 405 | FR-ACC-10, FR-ADM-07, API-17 |
| 29 | POST | `/messages/{messageId}/reply` | Contact | Yes | 200 401 404 405 | FR-ADM-07 |
| 30 | PUT | `/messages/{messageId}/status` | Contact | Yes | 200 401 404 405 | API-22 |
| 31 | GET | `/favorites` | Favorite | Yes | 200 401 404 405 | FR-PROD-05, FR-PROD-06, FR-ACC-06, API-16, NFR-06 |
| 32 | POST | `/favorites` | Favorite | Yes | 200 401 404 405 409 422 | FR-PROD-05, FR-PROD-06, FR-ACC-06, API-16, NFR-06 |
| 33 | GET | `/favorites/{favoriteId}` | Favorite | Yes | 200 401 404 405 | FR-PROD-05, FR-PROD-06, FR-ACC-06, API-16, NFR-06 |
| 34 | DELETE | `/favorites/{favoriteId}` | Favorite | Yes | 204 401 404 405 409 422 | FR-PROD-05, FR-PROD-06, FR-ACC-06, API-16, NFR-06 |
| 35 | GET | `/images` | Image | No | 200 404 405 | FR-ADM-04 |
| 36 | GET | `/invoices` | Invoice | Yes | 200 401 404 405 | FR-ACC-07, FR-ADM-02, API-14 |
| 37 | POST | `/invoices` | Invoice | Yes | 200 401 404 405 422 | FR-CHK-09, FR-CHK-10, API-13 |
| 38 | POST | `/invoices/guest` | Invoice | No | 200 422 | API-21 |
| 39 | GET | `/invoices/{invoiceId}` | Invoice | Yes | 200 401 404 405 | FR-ACC-08, API-14, NFR-06 |
| 40 | PUT | `/invoices/{invoiceId}` | Invoice | Yes | 200 401 404 405 422 | — (none) |
| 41 | PATCH | `/invoices/{invoiceId}` | Invoice | Yes | 200 401 404 405 422 | — (none) |
| 42 | GET | `/invoices/{invoice_number}/download-pdf` | Invoice | Yes | 200 401 404 405 | FR-ACC-09, API-14 |
| 43 | GET | `/invoices/{invoice_number}/download-pdf-status` | Invoice | Yes | 200 401 404 405 | FR-ACC-09, API-14 |
| 44 | PUT | `/invoices/{invoiceId}/status` | Invoice | Yes | 200 401 404 405 422 | FR-ADM-05, API-22 |
| 45 | GET | `/invoices/search` | Invoice | Yes | 200 401 404 405 | — (none) |
| 46 | QUERY | `/invoices/search` | Invoice | Yes | 200 401 415 | — (none) |
| 47 | POST | `/payment/check` | Payment | No | 200 | FR-CHK-07, FR-CHK-08, API-19 |
| 48 | GET | `/postcode-lookup` | Postcode | No | 200 422 502 | FR-CHK-04 |
| 49 | GET | `/products` | Product | No | 200 404 405 | FR-CAT-01, FR-CAT-02, FR-CAT-06..11, FR-CAT-14, FR-CAT-15, API-08, API-09, NFR-01 |
| 50 | POST | `/products` | Product | No | 200 404 405 422 | FR-ADM-04, API-22 |
| 51 | QUERY | `/products` | Product | No | 200 415 | FR-CAT-01, FR-CAT-02, FR-CAT-06..11, FR-CAT-14, FR-CAT-15, API-08, API-09, NFR-01 |
| 52 | GET | `/products/{productId}` | Product | No | 200 404 405 | FR-PROD-01, FR-PROD-04, FR-PROD-07, API-10 |
| 53 | PUT | `/products/{productId}` | Product | No | 200 404 405 422 | FR-ADM-04, API-22 |
| 54 | DELETE | `/products/{productId}` | Product | Yes | 204 401 404 405 409 422 | FR-ADM-04, API-20 |
| 55 | PATCH | `/products/{productId}` | Product | No | 200 404 405 422 | FR-ADM-04, API-22 |
| 56 | GET | `/products/{productId}/related` | Product | No | 200 404 405 | FR-PROD-03 |
| 57 | GET | `/products/search` | Product | No | 200 404 405 | FR-CAT-03, FR-CAT-04, FR-CAT-05, API-09 |
| 58 | QUERY | `/products/search` | Product | No | 200 415 | FR-CAT-03, FR-CAT-04, FR-CAT-05, API-09 |
| 59 | GET | `/products/{productId}/specs` | Product Spec | No | 200 | FR-PROD-01 |
| 60 | POST | `/products/{productId}/specs` | Product Spec | Yes | 201 401 422 | — (none) |
| 61 | GET | `/products/{productId}/specs/{specId}` | Product Spec | No | 200 | FR-PROD-01 |
| 62 | PUT | `/products/{productId}/specs/{specId}` | Product Spec | Yes | 200 401 | — (none) |
| 63 | DELETE | `/products/{productId}/specs/{specId}` | Product Spec | Yes | 204 401 | — (none) |
| 64 | GET | `/product-specs/names` | Product Spec | No | 200 | — (none) |
| 65 | GET | `/reports/total-sales-per-country` | Report | Yes | 200 401 404 | FR-ADM-08, API-05 |
| 66 | GET | `/reports/top10-purchased-products` | Report | Yes | 200 401 404 | FR-ADM-08, API-05 |
| 67 | GET | `/reports/top10-best-selling-categories` | Report | Yes | 200 401 404 | FR-ADM-08, API-05 |
| 68 | GET | `/reports/total-sales-of-years` | Report | Yes | 200 401 404 | FR-ADM-08, API-05 |
| 69 | GET | `/reports/average-sales-per-month` | Report | Yes | 200 401 404 | FR-ADM-08, API-05 |
| 70 | GET | `/reports/average-sales-per-week` | Report | Yes | 200 401 404 | FR-ADM-08, API-05 |
| 71 | GET | `/reports/customers-by-country` | Report | Yes | 200 401 404 | FR-ADM-08, API-05 |
| 72 | GET | `/sales-stream` | Stream | No | 200 | — (none) |
| 73 | POST | `/totp/setup` | TOTP | Yes | 200 400 | — (none) |
| 74 | POST | `/totp/verify` | TOTP | Yes | 200 400 | — (none) |
| 75 | GET | `/users` | User | Yes | 200 400 401 | FR-ADM-06, FR-ADM-10, API-05 |
| 76 | POST | `/users/register` | User | No | 201 400 401 403 409 422 | FR-AUTH-01..07, API-03 |
| 77 | POST | `/users/login` | User | No | 200 400 401 403 423 | FR-AUTH-08..11, FR-AUTH-15, FR-AUTH-16, API-01, API-02 |
| 78 | POST | `/users/forgot-password` | User | No | 200 400 401 403 | FR-AUTH-13, NFR-07 |
| 79 | POST | `/users/change-password` | User | Yes | 200 401 | FR-ACC-04, FR-ACC-05 |
| 80 | GET | `/users/me` | User | Yes | 200 401 | FR-ACC-02, API-04 |
| 81 | GET | `/users/logout` | User | Yes | 200 400 401 | FR-AUTH-12, API-07 |
| 82 | GET | `/users/refresh` | User | Yes | 200 400 401 | API-06, FR-AUTH-17, NFR-05 |
| 83 | GET | `/users/{userId}` | User | Yes | 200 401 404 405 | API-15, NFR-06 |
| 84 | PUT | `/users/{userId}` | User | Yes | 200 401 403 405 409 422 | FR-ACC-03, API-15 |
| 85 | DELETE | `/users/{userId}` | User | Yes | 204 401 403 404 405 409 | FR-ADM-10, API-15, API-20 |
| 86 | PATCH | `/users/{userId}` | User | Yes | 200 401 403 405 409 422 | FR-ADM-10, API-15 |
| 87 | GET | `/users/search` | User | Yes | 200 401 404 | FR-ADM-06 |
| 88 | QUERY | `/users/search` | User | Yes | 200 401 415 | FR-ADM-06 |
<!-- ENDPOINT-TABLE:END -->

Totals: 88 operations in 15 tags; the spec marks 44 as needing a token and 44 as public.

## 5. Authentication and session flow

```mermaid
sequenceDiagram
    actor U as User
    participant S as Web UI (SPA)
    participant L as localStorage
    participant A as REST API

    U->>S: email + password, click Login
    S->>A: POST /users/login {email, password}
    alt valid credentials
        A-->>S: 200 {access_token, token_type: bearer, expires_in: 300}
        S->>L: auth-token = access_token
        S->>A: GET /users/me (Authorization: Bearer token)
        A-->>S: 200 user (role only shown for admin)
        S-->>U: /account (customer) or /admin/dashboard (admin)
    else unknown user or wrong password
        A-->>S: 401 {error: Unauthorized}
        S-->>U: "Invalid email or password"
    else too many failed attempts [verify count]
        A-->>S: 423 Account locked
    end

    Note over S,A: Every protected call carries Authorization: Bearer token

    opt token near its 300 s lifetime
        S->>A: GET /users/refresh (old token)
        A-->>S: 200 {new access_token}
        Note over A: The old token now gets 401
        S->>L: auth-token = new token
    end

    U->>S: Sign out
    S->>A: GET /users/logout
    A-->>S: 200 {message: Successfully logged out}
    S->>L: remove auth-token
    Note over A: The token now gets 401
```

| Fact | Value | Evidence | SRS IDs |
| ----- | ----- | ----- | ----- |
| Token type | JWT, claims `iss`, `iat`, `exp`, `nbf`, `jti`, `sub`, `prv`, `role` | `storage-check-output.txt` | API-01 |
| Lifetime | `exp − iat` = 300 seconds | `storage-check-output.txt` | API-06, NFR-05 |
| Storage in the browser | `localStorage["auth-token"]` | `storage-check-output.txt` | FR-AUTH-08, FR-AUTH-12 |
| Refresh | New token; the old one is rejected at once | `api-probe-run2.txt` | API-06 |
| Two logins of one account | Both tokens work at the same time | `storage-check-output.txt` | — (test design) |
| Logout | Server-side: the token is rejected afterwards | `api-probe-run2.txt` | FR-AUTH-12, API-07 |
| Role check | Customer token on admin endpoints → 403 | `api-probe-run2.txt` | API-05, FR-ADM-01 |
| Ownership check | Another user's record → 404 "You are not authorized to view this user." | `api-probe-run2.txt` | API-15, NFR-06 |
| Route guard in the UI | Guests on `/account` or `/admin/*` are redirected to `/auth/login` | `ui-dump-guest.txt` | FR-AUTH-14, FR-ADM-01 |
| Lockout | Status 423 in the spec; count unknown | `openapi.json` | FR-AUTH-11 `[verify]` |
| Second factor | `POST /totp/setup` is called whenever the profile page opens | `ui-dump-customer.txt` | Out of scope (SRS 1.2) |
| Disabled account | Status 403 in the spec; admin user form has "Enabled" | `openapi.json`, `ui-dump-adminusers.txt` | FR-AUTH-16 `[verify]` |
| Expired session in the UI | Seen once: refresh → 500, then `POST /invoices` → 422 | `ui-dump-customer.txt` | FR-AUTH-17 `[verify]` |

## 6. Test seams

A seam is a place where a test can put the system into a state, or observe it, without going through the whole UI.

| # | Seam | What a test can do with it | Used for | Limits |
| - | ----- | ----- | ----- | ----- |
| S1 | REST API as a data builder | Register a user, create a cart, add items, place an order, add a favourite, all without the UI | Arrange steps of UI tests; all API tests (API-01..22) | No endpoint deletes an invoice or a contact message |
| S2 | Admin API for cleanup | Delete users, brands, categories and products that a test created | Teardown (rule: clean up own data) | Needs the admin account; never used on records the test did not create |
| S3 | `localStorage["auth-token"]` | Start a browser already signed in, through Playwright storage state | "Log in once" for UI tests (FR-ACC-*, FR-CHK-*) | The token lives 300 seconds, so the state must be fresh per run and refreshed in long runs |
| S4 | `sessionStorage["cart_id"]` | Create a cart through the API and hand it to the page before the app starts (`addInitScript`) | Cart and checkout UI tests start with a known cart (FR-CART-03..06, FR-CHK-*) | Per tab; not part of storage state `[verify: the app accepts an injected cart_id]` |
| S5 | `data-test` attributes | Stable locators on fields, buttons, messages and rows | All UI tests | A few elements have none (toast, cart remove button, pagination numbers) |
| S6 | Completion markers | `data-test="search_completed"`, `sorting_completed`, `filter_completed` appear when a list has finished updating | Waiting for catalog results without sleeps (FR-CAT-03..11) | Not present for paging `[verify]` |
| S7 | Network observation | Wait for a specific response, for example `QUERY /products`, and read its request body | Checking that the UI sends the right filter and shows what the API returned | Method is `QUERY`, not `GET` |
| S8 | Network interception | Replace an API answer with 500, 401 or a slow response (`page.route`) | Error handling and session-expiry behaviour in the UI (NFR-12, NFR-05) | Tests the UI only; says nothing about the real API |
| S9 | Public catalog reads | Read the seeded products, categories and brands to compute expected results at run time | Sort, filter and search oracles that survive a data reset | Other users can add brands and products at any time |
| S10 | Language menu | Switch the UI language | NFR-11; also proves that locators do not depend on English text | — |
| S11 | Buggy twin environment | Same app with seeded defects at `with-bugs.practicesoftwaretesting.com` | Proving that tests fail when the app is broken; defect hunting (B9) | Its defects are not documented |

## 7. Testability risks

| # | Risk | Effect on testing | Evidence | Mitigation |
| - | ----- | ----- | ----- | ----- |
| T1 | The shared database is reset on a schedule | The registered test account, carts and orders disappear mid-run; tests fail for reasons that are not defects | Admin `created_at` 2026-12-26 11:00:17 | Auth setup registers the account again when login fails; every test creates its own data; never hard-code a record ID |
| T2 | Other people use and change the same data | Seeded counts (50 products, 2 brands, "6 products found for 'hammer'") can change; a brand or product can appear or vanish | Other users' orders and accounts are visible in the admin lists | Compute expected values from the API at run time; assert on properties (sorted, all match the filter) instead of fixed counts |
| T3 | Tokens live 300 seconds and a refresh kills the old token | A long UI test loses its session; a shared token refreshed in one worker breaks the others | `api-probe-run1.txt` (12 calls failed after a refresh) | One login per worker; never share a token between workers; never call refresh from tests except in the refresh test |
| T4 | Accounts lock after failed logins | A negative login test can lock the shared test account and fail every later test | Spec: 423 | Negative login tests use unknown emails or a throwaway user; at most 1 wrong password per real account per run |
| T5 | Invoices and contact messages cannot be deleted | Every checkout test leaves an order; data grows until the next reset | No DELETE operation for `/invoices` or `/messages` in the spec | Keep order-placing tests few; rely on the reset; record this as a known limit in the test plan |
| T6 | The site is behind Cloudflare | A bot challenge or rate limit could block CI runners; results would differ from a local run | Cookie `cf_clearance` | Limit workers and retries in CI; tag failures that show a challenge page as environment failures; keep API tests independent of the browser |
| T7 | The spec and the live API disagree | Tests written from the spec assert the wrong thing | D2, D3, D4, D6 in the feature inventory; `POST /brands` is public in the spec | Verify before asserting (task A7); record each difference as a possible defect or an SRS gap |
| T8 | Feedback is shown in toasts that disappear | An assertion can miss the message | Toast after add to cart, update, delete | Assert right after the action with a web-first assertion; also assert the lasting state (badge, row, total) |
| T9 | No control over stock | "Out of stock" tests depend on which seeded product happens to be out of stock | `in_stock` is read-only for a customer | Find an out-of-stock product through the API at run time; skip with a clear message if none exists |
| T10 | Third-party calls behind the API | Postcode lookup returns unrelated data and can answer 502; leaked-password check depends on an outside list | `GET /postcode-lookup` answer; spec 502 | Do not assert on looked-up address values; overwrite the fields in the test; use generated strong passwords |
| T11 | The list uses the non-standard `QUERY` method | Proxies, tools and mocks that only know standard methods may not record or replay it | `ui-dump-catalog.txt` | Use Playwright's `fetch` with an explicit method in the API client; test `GET /products` and `QUERY /products` both |
| T12 | No access to logs or database | A failure cannot be traced to a server cause | Black-box constraint (SRS 2.3) | Keep traces, screenshots and the response body of every failed call |

## 8. Open questions for this document

| # | Question | Where it matters |
| - | ----- | ----- |
| A1 | Does the app accept a `cart_id` written into `sessionStorage` before it starts? | Seam S4 |
| A2 | After how many failed logins does 423 appear? | Auth flow, risk T4 |
| A3 | Which write endpoints really work without a token (`POST /brands`, `POST /categories`, `POST /products`, `PUT`, `PATCH`)? | Endpoint table, risk T7 |
| A4 | Does Cloudflare challenge headless browsers from a CI runner? | Risk T6 |
| A5 | Is there a completion marker after paging? | Seam S6 |
