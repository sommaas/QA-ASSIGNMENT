# Toolshop — Data flows and data model v1.1

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First version: level-0 and level-1 DFD, ER model, data dictionary, test ideas | Task A5, `docs/prompts/05-data-model.md` |
| 1.1 | 2026-12-26 | Brought in line with SRS v1.3 and task A7: a guest invoice has no user (0 or 1 user per invoice); invoices with 0 lines and without a payment exist live, shown beside the expected rule; the postcode provider is no longer drawn as an outside system; token and guest-order flows added; address, description and eco attributes added; quantity, age and status rules updated; a table that gives every store and entity its SRS IDs; test idea 12 split, idea 19 added; the 6 questions answered | Review round DESIGN-R1, findings 2, 20 to 26, 45 (`docs/00-ai-review-log.md`) |

This version traces to `docs/01-srs.md` v1.3 and to `docs/evidence/a7-verification.md` (V01 to V70).

## 1. Sources and limits

The database cannot be seen. The model below is rebuilt from what the API returns:

| Source | Used for |
| ----- | ----- |
| Response schemas in `docs/evidence/openapi.json` | Entities and attributes |
| Live responses (`api-probe-run2.txt`, and the keys of a real product, cart and invoice read on 2026-12-26) | Attributes the spec leaves out, foreign keys, nullability |
| Status codes 409 and 422 | Uniqueness and integrity rules |

An attribute is listed only if it appears in a schema or a live response; attributes that no test idea or requirement uses (timestamps, image credits) are left out. A relationship is listed only if a foreign-key field or a nested object shows it. Everything else is tagged `[inferred]` or `[verify]`.

## 2. Data flow diagram — level 0 (the whole system)

```mermaid
flowchart LR
    guest[Guest]
    customer[Customer]
    admin[Admin]
    pay[Payment endpoint<br/>inferred]
    leak[Leaked-password list<br/>inferred]

    sys((0<br/>Toolshop))

    guest -->|search terms, filters, registration data, login data, cart changes, contact message| sys
    sys -->|product lists, product details, cart, validation messages, token| guest
    customer -->|billing address, payment details, order confirmation, profile changes, favourites| sys
    sys -->|invoice number, invoices, favourites, own messages, profile| customer
    admin -->|brand, category, product and user changes, order status, replies| sys
    sys -->|orders, users, messages, sales reports| admin
    sys -->|payment method and details| pay
    pay -->|accepted or rejected| sys
    sys -->|password to check| leak
    leak -->|known or unknown| sys
```

| Flow | Evidence | SRS IDs |
| ----- | ----- | ----- |
| Guest ↔ system | `ui-dump-guest.txt`, `ui-dump-guestflows.txt` | FR-AUTH-01..11, FR-AUTH-13, FR-AUTH-14, FR-AUTH-16, FR-CAT-*, FR-PROD-*, FR-CART-*, FR-CON-01..03, API-21 |
| Customer ↔ system | `ui-dump-customer.txt`, `ui-dump-invoices.txt` | FR-CHK-*, FR-ACC-*, FR-PROD-05, FR-AUTH-12, FR-AUTH-17 |
| Admin ↔ system | `ui-dump-admin.txt`, `ui-dump-adminusers.txt` | FR-ADM-*, FR-AUTH-15, FR-AUTH-18 |
| System ↔ payment endpoint | `[inferred]` from the admin setting "Payment endpoint"; the hop cannot be seen from outside | No requirement for the hop; the check itself is FR-CHK-07, FR-CHK-08, API-19 |
| Postcode lookup | Removed as an outside flow in v1.1: the spec says the answer comes from "a local faker driver (default)", so it is part of process 4 | FR-CHK-04, API-13 |
| System ↔ leaked-password list | 422 "The given password has appeared in a data leak." `[inferred: an outside list]` | FR-AUTH-04 |

The context diagram of `docs/02-architecture.md` also shows Cloudflare and Google sign-in. They are not in the data flow diagrams: Cloudflare passes the same data through, and Google sign-in is out of scope (SRS 1.2).

## 3. Data flow diagram — level 1 (main processes)

Seven processes and six server-side data stores, plus the two stores in the browser.

```mermaid
flowchart TB
    guest[Guest]
    customer[Customer]
    admin[Admin]
    pay[Payment endpoint<br/>inferred]
    leak[Leaked-password list<br/>inferred]

    p1((1<br/>Manage identity<br/>and session))
    p2((2<br/>Browse catalog))
    p3((3<br/>Manage cart))
    p4((4<br/>Check out and<br/>place order))
    p5((5<br/>Manage own<br/>account data))
    p6((6<br/>Handle contact<br/>messages))
    p7((7<br/>Administer shop))

    d1[(D1 Users)]
    d2[(D2 Catalog:<br/>products, categories,<br/>brands, images, specs)]
    d3[(D3 Carts and<br/>cart items)]
    d4[(D4 Invoices, lines<br/>and payments)]
    d5[(D5 Favourites)]
    d6[(D6 Messages<br/>and replies)]
    b1[(B1 Browser localStorage:<br/>auth-token)]
    b2[(B2 Browser sessionStorage:<br/>cart_id)]

    guest -->|registration data, credentials| p1
    p1 -->|new user, failed-login count| d1
    d1 -->|user, role| p1
    p1 -->|token| b1
    b1 -->|token| p4
    b1 -->|token| p5
    b1 -->|token| p6
    b1 -->|token| p7
    p1 -->|password to check| leak
    leak -->|known or unknown| p1

    guest -->|search, filter, sort, page| p2
    d2 -->|products, categories, brands| p2
    p2 -->|product list, details| guest

    guest -->|product, quantity| p3
    d2 -->|price, in_stock| p3
    p3 -->|cart items| d3
    d3 -->|cart content, totals| p3
    p3 -->|cart id| b2
    b2 -->|cart id| p4

    customer -->|billing address, payment details| p4
    guest -->|guest order, API only| p4
    p4 -->|payment check| pay
    pay -->|result| p4
    d3 -->|cart items| p4
    d1 -->|user id| p4
    p4 -->|invoice, lines, payment| d4
    p4 -->|invoice number| customer

    customer -->|profile changes, password change, favourite| p5
    p5 -->|updated user| d1
    p5 -->|favourite| d5
    d5 -->|own favourites| p5
    d4 -->|own invoices| p5
    d6 -->|own messages| p5
    p5 -->|reply to own message| d6
    p5 -->|profile, invoices, favourites, messages| customer

    guest -->|name, email, subject, message| p6
    customer -->|subject, message| p6
    p6 -->|message with status NEW| d6

    admin -->|brand, category, product, user changes| p7
    p7 -->|changes| d2
    p7 -->|changes| d1
    admin -->|order status, reply| p7
    p7 -->|status| d4
    p7 -->|reply, status| d6
    d4 -->|orders, sales figures| p7
    p7 -->|lists and reports| admin
```

### Processes

| # | Process | Endpoints | SRS IDs |
| - | ----- | ----- | ----- |
| 1 | Manage identity and session | `POST /users/register`, `POST /users/login`, `GET /users/me`, `GET /users/refresh`, `GET /users/logout`, `POST /users/forgot-password` | FR-AUTH-01..18, API-01..07 |
| 2 | Browse catalog | `GET` and `QUERY /products`, `/products/search`, `GET /products/{id}`, `/products/{id}/related`, `/categories/tree`, `/brands` | FR-CAT-01..16, FR-PROD-01..07, API-08..10 |
| 3 | Manage cart | `POST /carts`, `POST /carts/{id}`, `GET /carts/{id}`, `PUT /carts/{id}/product/quantity`, `DELETE /carts/{id}/product/{productId}`, `DELETE /carts/{id}` (the UI calls it after an order, V42; the API does not empty the cart by itself) | FR-CART-01..08, FR-CHK-11, API-11, API-12 |
| 4 | Check out and place order | `GET /postcode-lookup`, `POST /payment/check`, `POST /invoices`, `POST /invoices/guest` (no token; not used by the UI, V46) | FR-CHK-01..10, API-13, API-19, API-21 |
| 5 | Manage own account data | `GET /users/me`, `PUT /users/{id}`, `POST /users/change-password`, `/favorites`, `GET /invoices`, `GET /invoices/{id}`, `GET /invoices/{number}/download-pdf-status`, `GET /invoices/{number}/download-pdf`, `GET /messages`, `GET /messages/{id}`, `POST /messages/{id}/reply` (V55) | FR-ACC-01..10, FR-PROD-05, FR-PROD-06, API-14..16 |
| 6 | Handle contact messages | `POST /messages`, `POST /messages/{id}/attach-file` | FR-CON-01..06, API-17 |
| 7 | Administer shop | `/brands`, `/categories`, `/products` writes, `GET /users`, `DELETE /users/{id}`, `PUT /invoices/{id}/status`, `POST /messages/{id}/reply`, `/reports/*` | FR-ADM-01..10, API-05, API-20, API-22 |

### Data stores

| # | Store | Holds | Written by | Read by | Evidence |
| - | ----- | ----- | ----- | ----- | ----- |
| D1 | Users | Account, address, role, enabled flag, failed-login count, TOTP flag | 1, 5, 7 | 1, 4, 5, 7 | `UserResponse`; admin `GET /users/me` |
| D2 | Catalog | Products, categories, brands, images, specs | 7 | 2, 3, 7 | `ProductResponse` and nested objects |
| D3 | Carts | Cart and cart items | 3 (also the delete that the UI sends after an order) | 3, 4 | Live `GET /carts/{id}`; V42 |
| D4 | Invoices | Invoice, invoice lines, payment | 4, 7 | 5, 7 | Live `GET /invoices/{id}` |
| D5 | Favourites | User–product pairs | 5 | 5 | `FavoriteResponse` |
| D6 | Messages | Contact messages and replies | 5 (reply), 6, 7 | 5, 7 | `ContactResponseFull`; V55 |
| B1 | Browser `localStorage` | `auth-token` | 1 | 1, 4, 5, 6 (customer message), 7 | `storage-check-output.txt` |
| B2 | Browser `sessionStorage` | `cart_id`, `cart_quantity` | 3 | 3, 4 | `storage-check-output.txt` |

## 4. Entity–relationship model

```mermaid
erDiagram
    USER |o--o{ INVOICE : places
    USER ||--o{ FAVORITE : keeps
    USER |o--o{ CONTACT_MESSAGE : sends
    USER ||--o{ CONTACT_REPLY : writes
    INVOICE ||--o{ INVOICE_LINE : contains
    INVOICE ||--o| PAYMENT : "is paid by"
    PRODUCT ||--o{ INVOICE_LINE : "is sold in"
    PRODUCT ||--o{ CART_ITEM : "is put in"
    PRODUCT ||--o{ FAVORITE : "is saved as"
    PRODUCT ||--o{ PRODUCT_SPEC : has
    CART ||--o{ CART_ITEM : contains
    CATEGORY ||--o{ PRODUCT : groups
    CATEGORY |o--o{ CATEGORY : "is parent of"
    BRAND ||--o{ PRODUCT : makes
    PRODUCT_IMAGE ||--o{ PRODUCT : illustrates
    CONTACT_MESSAGE ||--o{ CONTACT_REPLY : receives

    USER {
        string id PK "ULID"
        string email UK "max 256"
        string first_name "max 40"
        string last_name "max 20"
        date dob "expected 18 to 75 years ago"
        string phone "max 24"
        string street "in address, max 70"
        string house_number "in address, max 10"
        string city "in address, max 40"
        string state "in address, max 40"
        string country "in address, max 40"
        string postal_code "in address, max 10"
        string role "user or admin"
        boolean enabled
        int failed_login_attempts
        boolean totp_enabled
    }
    PRODUCT {
        string id PK
        string name
        string description
        number price
        boolean in_stock
        boolean is_eco_friendly
        boolean is_rental
        boolean is_location_offer
        string co2_rating "A to E"
        string category_id FK
        string brand_id FK
        string product_image_id FK
    }
    CATEGORY {
        string id PK
        string name
        string slug UK
        string parent_id FK "null for a root"
    }
    BRAND {
        string id PK
        string name
        string slug UK
    }
    PRODUCT_IMAGE {
        string id PK
        string file_name
        string title
    }
    PRODUCT_SPEC {
        string id PK
        string product_id FK
        string spec_name
        string spec_value
        string spec_unit "nullable"
    }
    CART {
        string id PK
        number additional_discount_percentage "nullable"
        number lat "nullable"
        number lng "nullable"
    }
    CART_ITEM {
        string id PK
        string cart_id FK
        string product_id FK
        int quantity "1 to 99"
        number discount_percentage "nullable"
    }
    INVOICE {
        string id PK
        string invoice_number UK "INV-yyyynnnnnn"
        string user_id FK "null for a guest order"
        datetime invoice_date
        string status
        number subtotal
        number total
        string billing_street
        string billing_city
        string billing_state
        string billing_country
        string billing_postal_code
    }
    INVOICE_LINE {
        string id PK
        string invoice_id FK
        string product_id FK
        number unit_price
        int quantity
        number discount_percentage
        number discounted_price
    }
    PAYMENT {
        string payment_method "5 values"
        json payment_details
    }
    FAVORITE {
        string id PK
        string user_id FK
        string product_id FK
    }
    CONTACT_MESSAGE {
        string id PK
        string user_id FK "null for a guest"
        string name "max 120"
        string email "max 256"
        string subject "max 120"
        string message "max 250"
        string status "NEW at creation"
    }
    CONTACT_REPLY {
        string id PK
        string message
        datetime created_at
    }
```

### Entities, keys and rules

14 entities. "Evidence" says how each key or rule is known.

| Entity | Primary key | Foreign keys | Uniqueness and integrity rules | Evidence |
| ----- | ----- | ----- | ----- | ----- |
| USER | `id` | — | `email` unique (409 "A customer with this email address already exists."); password ≥ 8 characters with 4 character classes (V05). Age: expected 18 to 75 years (FR-AUTH-05); live, exactly 18 years is refused, 76 to 90 years is accepted, and a body without `dob` is accepted (possible defects D21, D22, D23). The address is a nested object `address{}` in the answers, shown here as attributes of USER | `POST /users/register`; V02 to V05 |
| PRODUCT | `id` | `category_id`, `brand_id`, `product_image_id` | `price` is a number; `in_stock` is derived from a stock count the admin sees `[inferred]` | `ProductRequest`; admin list column "Stock" |
| CATEGORY | `id` | `parent_id` → CATEGORY | 2 levels seen: 3 roots, 16 children; `slug` unique `[verify: not checked in A7]` | `GET /categories/tree` |
| BRAND | `id` | — | `slug` unique: 409 "A brand already exists with this slug." (V59) | `BrandRequest`; V59 |
| PRODUCT_IMAGE | `id` | — | Read-only for testers (`GET /images` only) | `ImageResponse` |
| PRODUCT_SPEC | `id` | `product_id` | — | Live product details |
| CART | `id` | none: a cart has **no** `user_id` | Any caller who knows the ID can read and change the cart (no token needed) | Live `GET /carts/{id}` |
| CART_ITEM | `id` | `cart_id`, `product_id` | One line per (cart, product): adding again adds the quantities; `quantity` 1 to 99 (422 outside it, V31). Live, 99 and then 1 of the same product stores 100 (possible defect D30) | `api-probe-run1.txt`; V31 |
| INVOICE | `id` | `user_id` (null for a guest order, V46) | `invoice_number` unique `[inferred]`, format `INV-` + 4-digit year + 6 digits; the numbers are given out again after a database reset (`reset-observed.txt`). `status` starts as AWAITING_FULFILLMENT and changes by itself to AWAITING_SHIPMENT within 6 minutes (V47). `billing_state` and `billing_postal_code` are null when the order left them out (possible defect D34) | Live `POST /invoices`; V39, V46, V47 |
| INVOICE_LINE | `id` | `invoice_id`, `product_id` | Holds its own `unit_price`: a copy taken at order time `[verify]` | Live `GET /invoices/{id}` |
| PAYMENT | `[verify]` | `[inferred]` invoice | Expected: exactly one per invoice (nested object `payment`); method is 1 of 5 values. Live: an invoice left by a refused order has no payment (possible defect D36, V41) | Live `GET /invoices/{id}`; `verify-invoices-after.txt` |
| FAVORITE | `id` | `user_id`, `product_id` | (`user_id`, `product_id`) unique: 409 "Duplicate Entry" | `api-probe-run2.txt` |
| CONTACT_MESSAGE | `id` | `user_id` (nullable) | `subject` and `message` required; `status` = NEW at creation | `POST /messages` |
| CONTACT_REPLY | `id` | `[inferred]` message, user | — | `ContactReplyResponse` |

### Cardinalities

| Relationship | Cardinality | Evidence |
| ----- | ----- | ----- |
| USER — INVOICE | 0 or 1 : N (an invoice has 1 user, or none for a guest order; a user has 0 or more) | `invoice.user_id`; `"user_id":null` on a guest invoice (V46) |
| INVOICE — INVOICE_LINE | Expected by API-13: 1 : N with at least 1 line. Live: 0 or more; an order of an empty cart gives an invoice with 0 lines and total 0 (possible defect D35, V40), and so does a refused order of an unknown cart (possible defect D36, V41) | `invoicelines[]`; `verify-invoices-after.txt` |
| INVOICE — PAYMENT | Expected: 1 : 1. Live: 1 : 0 or 1 (an invoice left by a refused order has no payment, D36) | `payment{}`; `verify-invoices-after.txt` |
| PRODUCT — INVOICE_LINE | 1 : N | `invoice_line.product_id` |
| CART — CART_ITEM | 1 : N (0 or more) | `cart_items[]` |
| PRODUCT — CART_ITEM | 1 : N | `cart_item.product_id` |
| USER — PRODUCT through FAVORITE | N : M, each pair at most once | 409 on a duplicate |
| CATEGORY — CATEGORY | 1 : N (parent to children; a root has `parent_id` null) | `parent_id` |
| CATEGORY — PRODUCT | 1 : N | `product.category{}` |
| BRAND — PRODUCT | 1 : N | `product.brand{}` |
| PRODUCT_IMAGE — PRODUCT | 1 : N `[verify]` | `product.product_image{}`; the admin form picks an image from a list |
| PRODUCT — PRODUCT_SPEC | 1 : N | `specs[]` |
| USER — CONTACT_MESSAGE | 0..1 : N | `user_id` nullable (guest messages) |
| CONTACT_MESSAGE — CONTACT_REPLY | 1 : N | `replies[]` |
| USER — CART | **none** | The cart has no user field; the link exists only in the browser (`sessionStorage`) |

## 5. Order status values

Values (FR-ADM-05, API-22): AWAITING_FULFILLMENT (initial), ON_HOLD, AWAITING_SHIPMENT, SHIPPED, COMPLETED.

| Fact | Check | Class |
| ----- | ----- | ----- |
| A value outside the list → 422 "The selected status is invalid." | V52 | Confirmed |
| Any listed value can be set from any other: ON_HOLD, COMPLETED and SHIPPED were set freely. No requirement defines a forbidden transition, so no test may assume one | V52, V60 | Open: SRS question Q51 |
| A new order changes by itself from AWAITING_FULFILLMENT to AWAITING_SHIPMENT within 6 minutes | V47 | SRS gap D48 |
| Expected: only an admin changes a status. Live: any customer token changes the status of any order | V52 | Possible defect D40 |

A test asserts the status of an order only right after it was placed or right after the test itself set it.

## 6. Test ideas from the model

Each idea comes from a key, a relationship or a flow above.

| # | Test idea | Comes from | SRS IDs | Level |
| - | ----- | ----- | ----- | ----- |
| 1 | Register the same email twice → 409, and still exactly one user with that email in the admin search | USER.email unique | FR-AUTH-06, API-03 | API |
| 2 | Add the same product to favourites twice → 409 "Duplicate Entry", and the list holds it once | FAVORITE (user, product) unique | API-16, FR-ACC-06 | API |
| 3 | Add the same product to a cart twice → one line whose quantity is the sum | CART_ITEM one line per (cart, product) | FR-CART-02, API-11 | API |
| 4 | Invoice `total` = Σ (line `quantity` × `unit_price`), and the UI shows the same number at cart, invoice list and invoice details | INVOICE — INVOICE_LINE | FR-CHK-10, API-13, NFR-13 | API + UI |
| 5 | Customer B asks for customer A's invoice by ID (404), its PDF and PDF status (403 or 404, no file), lists invoices (0 of A's), and asks for A's user record (404) → never A's data; A reads each with 200 in the same test. Live, B gets the PDF (possible defect D41) | INVOICE.user_id, USER.id | FR-ACC-07, API-14, API-15, NFR-06 | API |
| 6 | Customer B tries to read and delete customer A's favourite by ID → A's favourite is unchanged | FAVORITE.user_id | API-16, NFR-06 | API |
| 7 | A cart has no owner: a cart created in another session can be read and changed with only its ID and no token (API-11 states it). Whether that is intended is SRS question Q36; NFR-06 does not cover carts, so this idea shows the behaviour and is no access-control test | CART has no user_id | API-11 | API |
| 8 | Order from a cart, then order the same cart again → the second answer is 4xx and exactly 1 invoice exists. Live: 201 twice and 2 invoices (possible defect D37); the cart keeps its item after an API order | Flow D3 → process 4 → D4 | FR-CHK-09, API-13 | API |
| 9 | Order with an empty cart and with an unknown cart ID → 4xx and the caller's invoice count is unchanged. Live: 201 for the empty cart (D35); 404 for the unknown cart, but an invoice is left behind (D36) | INVOICE — INVOICE_LINE at least 1 | API-13 | API |
| 10 | Add an out-of-stock product to a cart through the API, going around the disabled button | PRODUCT.in_stock | FR-PROD-04, API-12 | API |
| 11 | Cart quantity: 0, −1, 1, 99, 100, 1.5, text → only whole numbers from 1 to 99 are stored | CART_ITEM.quantity | FR-CART-05, API-12 | API |
| 12 | UI: ticking a parent category ticks all its sub-categories, the request carries their IDs, and every card belongs to one of them | CATEGORY parent — child | FR-CAT-08 | UI |
| 13 | Guest message has `user_id` null and the typed name; customer message carries the customer's ID and appears under My messages | CONTACT_MESSAGE.user_id nullable | FR-CON-04, FR-CON-05, FR-ACC-10, API-17 | API + UI |
| 14 | Delete a brand that still has products → refused (409), brand and products unchanged. Only with a brand the test created | BRAND — PRODUCT | FR-ADM-03, API-20 | API |
| 15 | Two orders placed at the same moment get two different invoice numbers. No requirement asks for uniqueness under parallel orders (API-13 fixes the format only); kept as an exploratory idea, not as a test of a requirement | INVOICE.invoice_number unique `[inferred]` | none | API, exploratory |
| 16 | After a refresh the old token is refused; after logout the token is refused | Store B1 and process 1 | API-06, API-07, FR-AUTH-12 | API |
| 17 | Open a second tab: the session is shared (`localStorage`) but the cart is not (`sessionStorage`) | Stores B1 and B2 | FR-CART-07 | UI |
| 18 | Field length limits from the data dictionary: first name 40 and 41 characters, last name 20 and 21, message 250 and 251 | USER and CONTACT_MESSAGE lengths | FR-ACC-03, FR-CON-03, API-03, API-17 | API |
| 19 | API: `by_category` with the IDs of the sub-categories returns only products of those categories; a parent ID alone returns 0 products (API-09 states it; SRS gap D27) | CATEGORY parent — child | API-09 | API |

## 7. Stores and entities by requirement

Every store and entity with the requirements whose tests read or write it. "none" means no requirement asks for it; those are decided in `docs/06-compliance-review.md`, section 3. A cardinality row traces through its two entities.

| Element | SRS IDs |
| ----- | ----- |
| D1 Users; USER | FR-AUTH-01..11, FR-AUTH-16, FR-ACC-02..05, FR-ADM-06, FR-ADM-10, API-01..03, API-15, API-20 |
| D2 Catalog; PRODUCT, CATEGORY, BRAND | FR-CAT-01..16, FR-PROD-01..04, FR-ADM-03, FR-ADM-04, FR-ADM-09, API-08..10, API-20, API-22 |
| PRODUCT_SPEC | FR-PROD-01 |
| PRODUCT_IMAGE | FR-ADM-04 (the product form picks an image); otherwise none |
| D3 Carts; CART, CART_ITEM | FR-CART-01..08, FR-CHK-11, API-11, API-12 |
| D4 Invoices; INVOICE, INVOICE_LINE, PAYMENT | FR-CHK-05..10, FR-ACC-07..09, FR-ADM-02, FR-ADM-05, API-13, API-14, API-21, API-22, NFR-06, NFR-13 |
| D5 Favourites; FAVORITE | FR-PROD-05, FR-PROD-06, FR-ACC-06, API-16, NFR-06 |
| D6 Messages; CONTACT_MESSAGE, CONTACT_REPLY | FR-CON-01..06, FR-ACC-10, FR-ADM-07, API-17, API-22 |
| B1 `localStorage` | FR-AUTH-08, FR-AUTH-12, FR-AUTH-17, API-06 |
| B2 `sessionStorage` | FR-CART-01, FR-CART-07, FR-CHK-11 |
| Attributes `CART.additional_discount_percentage`, `CART.lat`, `CART.lng`, the discount attributes of CART_ITEM and INVOICE_LINE, `PRODUCT.is_location_offer`, `USER.totp_enabled` | none: the discount rules are open (Q41), two-factor login is out of scope (SRS 1.2) |

## 8. Questions of v1.0 and their answers

| # | Question | Answer |
| - | ----- | ----- |
| M1 | Are brand and category slugs unique (409)? | Brand: yes (V59). Category: not checked `[verify]` |
| M2 | Is the invoice line price a copy taken at order time? | Still open `[verify]`: it would need a price change of a product, which is a shared record |
| M3 | Can an invoice have zero lines (order with an empty cart)? | Live: yes, 201 with 0 lines and total 0 (possible defect D35, V40) |
| M4 | Is a cart removed or emptied after an order? | The API leaves the cart as it is; the UI deletes it with `DELETE /carts/{id}` (V42) |
| M5 | Which order status transitions are allowed, and who may make them? | Section 5: no transition is refused; live, any customer token can make them (possible defect D40) |
| M6 | Is a cart readable by anyone who knows its ID by design? | Still open: SRS question Q36 |
