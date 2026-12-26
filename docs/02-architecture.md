# Toolshop — System architecture for testing v1.1

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First version: context, containers, all endpoints, auth flow, test seams, testability risks | Task A4, `docs/prompts/04-architecture.md` |
| 1.1 | 2026-12-26 | Brought in line with SRS v1.3 and task A7: auth flow redrawn (refresh happens on page load, not near expiry; registration, disabled account and the 500 for guests added); outside systems with no evidence removed from the context diagram; container diagram and screen table agree; SRS IDs on every seam and risk; address rule for orders in T10; risks T13 to T15 added; the hourly reset recorded; the 5 questions answered | Review round DESIGN-R1, findings 1, 11, 14 to 21, 27 to 29, 44, 45 (`docs/00-ai-review-log.md`) |

This version traces to `docs/01-srs.md` v1.3 and to `docs/evidence/a7-verification.md` (V01 to V70).

## 1. Purpose and sources

This document describes the system as a tester needs to see it: what talks to what, which endpoints exist, how a session works, where a test can observe or control the system, and what makes it hard to test.

It is a black-box view. Every box and arrow comes from one of these sources:

| Source | Used for |
| ----- | ----- |
| `docs/evidence/openapi.json` (88 operations) | Endpoints, methods, auth flags, status codes |
| `docs/evidence/ui-dump-*.txt` | Which API calls each screen makes |
| `docs/evidence/api-probe-run2.txt` | Real status codes and bodies |
| `docs/evidence/storage-check-output.txt` | Where the browser keeps the session and the cart |
| `docs/evidence/a7-verification.md`, `verify-ui-output.txt` | What was checked live in task A7 (V01 to V70) |
| `docs/evidence/design-checks-output.txt`, `reset-observed.txt` | The cart seam with one and two keys; the database reset |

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
        db[(Database<br/>inferred, reset about every hour)]
    end

    cdn[Cloudflare<br/>cf_clearance cookie seen]
    google[Google sign-in<br/>out of scope]
    pay[Payment endpoint<br/>inferred from an admin settings field]
    leak[Leaked-password check<br/>inferred from the 422 message]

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
    api -.-> pay
    api -.-> leak
```

| Element | Evidence | SRS IDs |
| ----- | ----- | ----- |
| Guest, Customer, Admin | Roles seen in the UI; JWT claim `role` = `user` or `admin` | SRS 2.1, FR-AUTH-08, FR-AUTH-15, FR-ADM-01 |
| Web UI (SPA) | Footer "Angular 20.0.5"; routes change without a page load | All FR |
| REST API | OpenAPI 5.0.0; every screen's data comes from it | API-01..22 |
| Database | `[inferred]` Data persists between requests. The admin record's `created_at` was 2026-12-26 11:00:17 and later 12:00:19: 2 resets, 1 hour apart; after the second one the project account, its invoices and another user's product were gone (`reset-observed.txt`) | No requirement; environment (SRS 2.2, Q26) |
| Cloudflare | Cookie `cf_clearance` on `.practicesoftwaretesting.com` | No requirement; shown because it is a risk to the test runs (T6) |
| Google sign-in | Button "Sign in with Google" on Login | Out of scope (SRS 1.2) |
| Postcode lookup | Not an outside system by default: the spec says the answer comes from "a local faker driver (default)"; an outside service is a configuration option. The box was removed in v1.1; the call is endpoint row 48 and IF-12 | FR-CHK-04, API-13 |
| Payment endpoint | `[inferred]` The admin settings page has a field "Payment endpoint". Whether `POST /payment/check` calls it cannot be seen from outside; the requirements ask only for `POST /payment/check` | No requirement for the outside hop; FR-CHK-07, FR-CHK-08, API-19 for the check itself |
| Leaked-password check | 422 "The given password has appeared in a data leak." | FR-AUTH-04 |
| Email delivery | Removed in v1.1: no mail was ever observed, and the spec says forgot password "actually sets the password to `welcome02`" (V10, D15) | Out of scope (SRS 1.2) |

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
    routes -->|/product/:id add to cart| cart
    routes -->|/checkout step 1| cart
    routes -->|/checkout steps 3 and 4| invoice
    routes -->|/account/*| user
    routes -->|/account/favorites| fav
    routes -->|/account/invoices| invoice
    routes -->|/contact , /account/messages| contact
    routes -->|/admin/*| report
    routes -->|/admin/*| invoice
    routes -->|/admin/*| cat
    routes -->|/admin/*| product
    routes -->|/admin/*| user
    routes -->|/admin/*| contact
    routes -->|every page load| user
    routes -->|/account/profile| totp
    routes --- ls
    routes --- ss
```

| Screen (route) | API calls seen | SRS area |
| ----- | ----- | ----- |
| Home `/` | `QUERY /products`, `QUERY /products/search`, `GET /categories/tree`, `GET /brands`, `GET /product-specs/names` | CAT |
| Category `/category/:slug`, Rentals `/rentals` | `QUERY /products`, `GET /categories/tree`, `GET /brands` | CAT |
| Product `/product/:id` | `GET /products/{id}`, `GET /products/{id}/related`, `POST /carts`, `POST /carts/{id}`, `POST /favorites` | PROD, CART |
| Checkout `/checkout` | `GET /carts/{id}`, `PUT /carts/{id}/product/quantity`, `DELETE /carts/{id}/product/{productId}`, `GET /postcode-lookup`, `POST /payment/check`, `POST /invoices`, then `DELETE /carts/{id}` after an order (V42) | CART, CHK |
| Login, Register, Forgot password `/auth/*` | `POST /users/login`, `POST /users/register`, `POST /users/forgot-password`, `GET /users/me` | AUTH |
| Account `/account/*` | `GET /users/me`, `PUT /users/{id}`, `POST /users/change-password`, `POST /totp/setup`, `GET /favorites`, `DELETE /favorites/{id}`, `GET /invoices?page=1`, `GET /invoices/{id}`, `GET /invoices/{number}/download-pdf-status`, `GET /messages?page=1`, `GET /messages/{id}` (V55) | ACC |
| Contact `/contact` | `POST /messages`, `POST /messages/{id}/attach-file` when a file is attached (V57) | CON |
| Admin `/admin/*` | `GET /reports/*`, `GET /invoices?page=1`, `GET /brands`, `GET /categories`, `QUERY /products`, `QUERY /brands/search`, `QUERY /invoices/search`, `GET /images`, `GET /users?page=1`, `GET /messages?page=1` (`verify-ui-output.txt`, admin) | ADM |
| Every page, at load | `GET /users/me`; when it answers 401, `GET /users/refresh` (section 5) | AUTH |

Two facts that shape the tests:

- The UI lists products with the HTTP method **`QUERY`** and a JSON body, not `GET` with a query string. A test that waits for `GET /products?...` never sees it.
- The cart ID lives in **`sessionStorage`**, so a cart belongs to one browser tab. A new tab in the same session has no cart. Playwright's saved storage state keeps `localStorage` (the token) but not `sessionStorage` (the cart).

## 4. All endpoints

Method, path, tag, "Token needed" and "Status codes" are generated from the spec by `docs/evidence/tools/endpoint-table.js`, so none of them is typed by hand. The **SRS IDs** column is a mapping kept by hand in that script (62 rules, checked against SRS v1.3 in round DESIGN-R1): an endpoint cites a requirement only when the requirement's criteria need the call.

"Token needed" and "Status codes" are what the **spec** says, not what the live API does. The live API differs on at least 10 rows (for example `POST /invoices` answers 201, not 200; `GET /users/refresh` can answer 500). Every known difference is in `docs/01-srs.md` section 7.2 and in the interface of that endpoint in `docs/04-interfaces.md`; a test takes its expected status from the SRS, never from this column. "— (none)" means no requirement asks for the endpoint (18 operations; each is decided in `docs/06-compliance-review.md`, section 3).

<!-- ENDPOINT-TABLE:START -->
| # | Method | Path | Tag | Token needed (spec) | Status codes (spec) | SRS IDs |
| - | ----- | ----- | ----- | ----- | ----- | ----- |
| 1 | GET | `/brands` | Brand | No | 200 404 405 | FR-CAT-09, FR-ADM-03 |
| 2 | POST | `/brands` | Brand | No | 201 404 405 409 422 | FR-ADM-03, API-22 |
| 3 | GET | `/brands/{brandId}` | Brand | No | 200 404 405 | FR-ADM-03 |
| 4 | PUT | `/brands/{brandId}` | Brand | No | 200 404 405 409 422 | FR-ADM-03, API-22 |
| 5 | DELETE | `/brands/{brandId}` | Brand | Yes | 204 401 403 404 405 409 422 | FR-ADM-03, API-20 |
| 6 | PATCH | `/brands/{brandId}` | Brand | No | 200 404 405 409 422 | FR-ADM-03, API-22 |
| 7 | GET | `/brands/search` | Brand | No | 200 404 405 | — (none) |
| 8 | QUERY | `/brands/search` | Brand | No | 200 415 | — (none) |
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
| 19 | GET | `/categories/tree/{categoryId}` | Category | No | 200 404 405 | — (none) |
| 20 | GET | `/categories/search` | Category | No | 200 404 405 | — (none) |
| 21 | QUERY | `/categories/search` | Category | No | 200 415 | — (none) |
| 22 | PUT | `/categories/{categoryId}` | Category | No | 200 404 405 409 422 | FR-ADM-09, API-22 |
| 23 | DELETE | `/categories/{categoryId}` | Category | Yes | 204 401 404 405 409 422 | FR-ADM-09, API-20 |
| 24 | PATCH | `/categories/{categoryId}` | Category | No | 200 404 405 409 422 | FR-ADM-09, API-22 |
| 25 | GET | `/messages` | Contact | Yes | 200 401 404 405 | FR-ACC-10, FR-ADM-07, FR-CON-05, API-04, API-17 |
| 26 | POST | `/messages` | Contact | No | 200 404 405 | FR-CON-01, FR-CON-03, FR-CON-04, API-17 |
| 27 | POST | `/messages/{messageId}/attach-file` | Contact | No | 200 404 405 | FR-CON-06 |
| 28 | GET | `/messages/{messageId}` | Contact | Yes | 200 401 404 405 | FR-ACC-10, FR-ADM-07, FR-CON-05, API-04, API-17 |
| 29 | POST | `/messages/{messageId}/reply` | Contact | Yes | 200 401 404 405 | FR-ADM-07, FR-ACC-10, API-22 |
| 30 | PUT | `/messages/{messageId}/status` | Contact | Yes | 200 401 404 405 | API-22 |
| 31 | GET | `/favorites` | Favorite | Yes | 200 401 404 405 | FR-ACC-06, API-04, API-16 |
| 32 | POST | `/favorites` | Favorite | Yes | 200 401 404 405 409 422 | FR-PROD-05, FR-PROD-06, API-04, API-16 |
| 33 | GET | `/favorites/{favoriteId}` | Favorite | Yes | 200 401 404 405 | API-16, NFR-06 |
| 34 | DELETE | `/favorites/{favoriteId}` | Favorite | Yes | 204 401 404 405 409 422 | FR-ACC-06, API-16, NFR-06 |
| 35 | GET | `/images` | Image | No | 200 404 405 | FR-ADM-04 |
| 36 | GET | `/invoices` | Invoice | Yes | 200 401 404 405 | FR-ACC-07, FR-ADM-02, API-04, API-14 |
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
| 48 | GET | `/postcode-lookup` | Postcode | No | 200 422 502 | FR-CHK-04, API-13 |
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
| 59 | GET | `/products/{productId}/specs` | Product Spec | No | 200 | — (none) |
| 60 | POST | `/products/{productId}/specs` | Product Spec | Yes | 201 401 422 | — (none) |
| 61 | GET | `/products/{productId}/specs/{specId}` | Product Spec | No | 200 | — (none) |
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
| 76 | POST | `/users/register` | User | No | 201 400 401 403 409 422 | FR-AUTH-01, FR-AUTH-03..07, API-03 |
| 77 | POST | `/users/login` | User | No | 200 400 401 403 423 | FR-AUTH-08, FR-AUTH-09, FR-AUTH-11, FR-AUTH-15, FR-AUTH-16, API-01, API-02 |
| 78 | POST | `/users/forgot-password` | User | No | 200 400 401 403 | FR-AUTH-13, NFR-07 |
| 79 | POST | `/users/change-password` | User | Yes | 200 401 | FR-ACC-04, FR-ACC-05 |
| 80 | GET | `/users/me` | User | Yes | 200 401 | FR-ACC-02, API-04 |
| 81 | GET | `/users/logout` | User | Yes | 200 400 401 | FR-AUTH-12, API-07 |
| 82 | GET | `/users/refresh` | User | Yes | 200 400 401 | API-06, FR-AUTH-17, NFR-05 |
| 83 | GET | `/users/{userId}` | User | Yes | 200 401 404 405 | API-15, NFR-06 |
| 84 | PUT | `/users/{userId}` | User | Yes | 200 401 403 405 409 422 | FR-ACC-03, API-15 |
| 85 | DELETE | `/users/{userId}` | User | Yes | 204 401 403 404 405 409 | FR-ADM-10, API-15, API-20 |
| 86 | PATCH | `/users/{userId}` | User | Yes | 200 401 403 405 409 422 | FR-ADM-10, FR-AUTH-11, FR-AUTH-16, API-15 |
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

    Note over U,A: Registration (FR-AUTH-01)
    U->>S: registration form, click Register
    S->>A: POST /users/register
    A-->>S: 201 user, no token
    S-->>U: /auth/login, no message (D49)

    Note over U,A: Login (FR-AUTH-08, 09, 11, 16)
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
    else empty body (API only)
        A-->>S: 401 {error: Invalid login request}
    else account disabled
        A-->>S: 403 {error: Account disabled}
    else 3 failed logins in a row before this one
        A-->>S: 423 {error: Account locked, too many failed attempts ...}
    end

    Note over S,A: Every protected call carries Authorization: Bearer token

    Note over U,A: Every page load
    S->>A: GET /users/me
    alt token younger than 300 s
        A-->>S: 200 user
    else token older than 300 s
        A-->>S: 401
        S->>A: GET /users/refresh (old token)
        A-->>S: 200 {new access_token}
        Note over A: The old token now gets 401
        S->>L: auth-token = new token
    else no token (guest)
        A-->>S: 401
        S->>A: GET /users/refresh (no token)
        A-->>S: 500 Server Error (possible defect D24)
    end

    Note over S,A: Nothing is sent while a page stays open. An action with a token older than 300 s gets 401 and the page shows no error (D50)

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
| Refresh | New token; the old one is rejected at once; a refresh with the old one → 401 "Token is not valid". The app refreshes only at a page load whose `GET /users/me` answered 401, never while a page stays open | V13, V14 | API-06, FR-AUTH-17 |
| Refresh with no token | 500 "Server Error" on every page load of a guest (9 of 9 guest pages in the A7 browser run); for the guest case the order of the two calls in the diagram was not established | V13; `verify-ui-output.txt`, guest-redirects | NFR-12, API-06 (possible defect D24) |
| Registration | 201, then the browser is on `/auth/login` with no message and no token | V01 | FR-AUTH-01 (SRS gap D49) |
| Two logins of one account | Both tokens work at the same time; a refresh or logout of one does not affect the other | `storage-check-output.txt`, V68 | API-06 |
| Logout | Server-side: the token is rejected afterwards | `api-probe-run2.txt` | FR-AUTH-12, API-07 |
| Role check | Customer token on admin endpoints → 403 | `api-probe-run2.txt` | API-05, FR-ADM-01 |
| Ownership check | Another user's record → 404 "You are not authorized to view this user." | `api-probe-run2.txt` | API-15, NFR-06 |
| Route guard in the UI | Guests on `/account` or `/admin/*` end on `/auth/login` (V11). A customer on an admin page also ends on `/auth/login` and stays signed in (V58) | V11, V58 | FR-AUTH-14, FR-ADM-01 |
| Lockout | After 3 failed logins in a row every login → 423, also with the correct password; a success before that sets the counter to 0; an admin `PATCH` of `failed_login_attempts` to 0 unlocks | V08 | FR-AUTH-11 |
| Second factor | `POST /totp/setup` is called whenever the profile page opens | `ui-dump-customer.txt` | Out of scope (SRS 1.2) |
| Disabled account | Login → 403 `{"error":"Account disabled"}` | V09 | FR-AUTH-16 |
| Expired session in the UI | After 320 idle seconds on checkout step 4, "Confirm" sends `POST /invoices` → 401; the page shows no error, the cart is kept, no invoice is made. The earlier "refresh → 500, then 422" (D12) had other causes: D24 and the address rule D33 | V14 | FR-AUTH-17 (possible defect D50) |

## 6. Test seams

A seam is a place where a test can put the system into a state, or observe it, without going through the whole UI. "SRS IDs" names the requirements whose tests use the seam; "none" means the seam serves the test design only and no requirement asks for it.

| # | Seam | What a test can do with it | Used for | Limits | SRS IDs |
| - | ----- | ----- | ----- | ----- | ----- |
| S1 | REST API as a data builder | Register a user, create a cart, add items, place an order, add a favourite, all without the UI | Arrange steps of UI tests; all API tests | No endpoint deletes an invoice or a contact message. An order needs the city and state of `GET /postcode-lookup` (V38) | API-03, API-11, API-13, API-16, API-17 |
| S2 | Admin API for cleanup | Delete users, brands and categories that a test created | Teardown | Needs the admin account; never used on records the test did not create. A user who placed an order or wrote a message reply cannot be deleted: 409 (V61, `design-checks-output.txt` E3) | API-20; SRS 2.3 |
| S3 | `localStorage["auth-token"]` | Start a browser already signed in: a token from `POST /users/login` placed in storage before the page loads | Signed-in UI tests (FR-ACC-*, FR-CHK-*) | The token lives 300 seconds. A stored login is used for at most 200 seconds, then replaced by a new API login; tests never call refresh (ADR 0002, decision 2) | FR-AUTH-08, API-01, API-06 |
| S4 | `sessionStorage["cart_id"]` and `["cart_quantity"]` | Create a cart through the API and hand both keys to the page before the app starts (`addInitScript`) | Cart and checkout UI tests start with a known cart (FR-CART-03..06, FR-CHK-*) | Per tab; not part of a saved storage state. Both keys are needed: with `cart_id` alone the badge is missing until the cart page has been opened (V66, `design-checks-output.txt` E2) | FR-CART-01, FR-CART-07, API-11 |
| S5 | `data-test` attributes | Stable locators on fields, buttons, messages and rows | All UI tests | A few elements have none (toast, cart remove button, pagination numbers) | none |
| S6 | Completion markers | `data-test="search_completed"`, `sorting_completed`, `filter_completed` appear when a list has finished updating | Waiting for catalog results without sleeps | Not known for paging `[verify]` | FR-CAT-03..11 |
| S7 | Network observation | Wait for a specific response, for example `QUERY /products`, and read its request body | Checking that the UI sends the right filter and shows what the API returned; counting 5xx answers | Method is `QUERY`, not `GET`. Every guest page load has one 500 (T13) | API-09, NFR-12 |
| S8 | Network interception | Replace an API answer with 500, 401 or a delayed response (`page.route`) | Showing a screen state that cannot be produced from outside | A test that uses it says nothing about the real API. It carries the tag `@mocked` and the ID of the requirement it illustrates, and it is **not** counted as coverage of that requirement in the traceability matrix (ADR 0002, decision 3) | none |
| S9 | Public catalog reads | Read products, categories and brands to compute expected results at run time | Sort, filter and search oracles that survive a reset and other users' changes | Other users add brands and products at any time. The home page always sends `between=price,1,100` and `is_rental=false`, so an expected home-page list applies the same two limits (IF-06) | API-08, API-09, API-10, FR-CAT-01 |
| S10 | Language menu | Switch the UI language | Also proves that locators do not depend on English text | — | NFR-11 |
| S11 | Buggy twin environment | Same app with seeded defects at `with-bugs.practicesoftwaretesting.com` | Proving that tests fail when the app is broken; defect hunting (task B9) | Its defects are not documented | none |

## 7. Testability risks

"SRS IDs" names the requirements whose tests the risk threatens.

| # | Risk | Effect on testing | Evidence | Mitigation | SRS IDs |
| - | ----- | ----- | ----- | ----- | ----- |
| T1 | The shared database is reset about every hour, shortly after the full hour | The project account, carts and orders disappear; a run that crosses the reset fails for reasons that are not defects | Admin `created_at` 11:00:17, then 12:00:19; project account gone (`reset-observed.txt`) | Setup registers the account again when login answers 401; every test creates its own data; a run reads the admin `created_at` at start and end and is invalid when it changed; no run is started in the last 15 minutes of an hour | All; SRS 2.2 |
| T2 | Other people use and change the same data | Seeded counts change; a brand or product can appear or vanish. In the 42 minutes after a reset all users together placed 20 orders, and the user count rose from 125 to 136 within 9 minutes | V70; `reset-observed.txt` | Compute expected values from the API at run time; assert on properties (sorted, all match the filter) instead of fixed counts | FR-CAT-01..10, API-08, API-09 |
| T3 | Tokens live 300 seconds and a refresh kills the old token | A test that runs past 300 seconds loses its session; a token refreshed by one worker stops working for every other holder | V12, V13; `api-probe-run1.txt` (12 calls failed after a refresh) | No test runs longer than 60 seconds; a stored login is replaced after 200 seconds, so the app never refreshes a token that another worker holds; tests call refresh only in the refresh test, with their own login | API-06, NFR-05, FR-AUTH-17 |
| T4 | Accounts lock after 3 failed logins | A negative login test can lock the project account and fail every later test | V08 | Wrong passwords only against unknown emails or a throwaway user the test created; never against the project account or a demo account | FR-AUTH-09, FR-AUTH-11, API-02 |
| T5 | Invoices and contact messages cannot be deleted | Every checkout test leaves an order until the next reset | No DELETE operation for `/invoices` or `/messages` in the spec | Keep order-placing tests few; the hourly reset removes them | API-13, API-17 |
| T6 | The site is behind Cloudflare | A bot challenge or rate limit could block CI runners | Cookie `cf_clearance` | At most 4 workers; failures that show a challenge page are environment failures; API tests do not need the browser. Not yet tried from a CI runner `[verify]` | none (environment) |
| T7 | The spec and the live API disagree | Tests written from the spec assert the wrong thing | SRS section 7.2 (17 rows) | Expected results come from the SRS, which records each difference as a possible defect or an SRS gap | API-01 to API-22 |
| T8 | Feedback is shown in toasts that disappear | An assertion can miss the message | Toast after add to cart, update, delete | Assert right after the action with a web-first assertion; also assert the lasting state (badge, row, total) | NFR-14 |
| T9 | No control over stock | "Out of stock" tests depend on which product happens to be out of stock | `in_stock` is read-only for a customer | Find an out-of-stock product through the API at run time. If none exists the test is skipped with that reason, and a skipped P1 test makes the run incomplete: the execution report lists it as "not verified", not as passed | FR-PROD-04, FR-CAT-14 |
| T10 | The postcode lookup returns made-up addresses, and an order is accepted only with them | A test that sends a real address, or overwrites the looked-up city and state, gets 422 and places no order | V38 (D33); spec: "a local faker driver (default)" | The order builder calls `GET /postcode-lookup` and sends its city and state; the street is free. No test compares the looked-up values with a real place | FR-CHK-03, FR-CHK-04, API-13 |
| T11 | The list uses the non-standard `QUERY` method | Proxies, tools and mocks that only know standard methods may not record or replay it | `ui-dump-catalog.txt`; V67 | The API client sends `QUERY` with an explicit method (works, V67); `GET /products` and `QUERY /products` are both tested | API-09 |
| T12 | No access to logs or database | A failure cannot be traced to a server cause | Black-box constraint (SRS 2.3) | A trace, a screenshot and the response body of the failed call are kept for every failed test (trace setting `retain-on-failure`, ADR 0001) | none (SRS 2.3) |
| T13 | Every page load of a guest causes a 500 | A test that counts 5xx answers during a journey always counts this one | V13; 9 of 9 guest pages (`verify-ui-output.txt`) | The NFR-12 test counts every 5xx answer and names the endpoint; the refresh 500 is its known failure (possible defect D24), not an excluded case | NFR-12, API-06 |
| T14 | Some test users cannot be deleted | A throwaway user who placed an order or wrote a message reply answers 409 on delete; teardown cannot remove it | V61; `design-checks-output.txt` E3 | Teardown records a 409 and does not fail the test; where a test needs an order it uses the project account as the owner, so that the throwaway "other customer" stays deletable; left-over users go with the hourly reset | API-20 |
| T15 | The demo admin account is public | Any visitor can lock it with 3 wrong logins or replace its password through forgot password; then nothing the run created can be removed | SRS 2.1; V08, V10 | Setup logs in as admin before any test creates data; when that login fails the run stops and is reported as an environment failure | FR-AUTH-11, FR-AUTH-13, API-20 |

## 8. Questions of v1.0 and their answers

| # | Question | Answer |
| - | ----- | ----- |
| A1 | Does the app accept a `cart_id` written into `sessionStorage` before it starts? | Yes; `cart_quantity` is needed as well for the badge (V66, `design-checks-output.txt` E2) |
| A2 | After how many failed logins does 423 appear? | After 3; the 4th login and every later one → 423 (V08) |
| A3 | Which write endpoints really work without a token? | `POST` and `PUT` on brands and categories (possible defect D44, V62). Product writes with no token reach validation; creating a product with no token was not executed |
| A4 | Does Cloudflare challenge headless browsers from a CI runner? | Still open `[verify]`; answered in task B7 |
| A5 | Is there a completion marker after paging? | Still open `[verify]`; the paging tests wait for the `QUERY /products` response instead (S7) |
