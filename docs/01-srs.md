# Toolshop — Software Requirements Specification v1.5

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First draft written by the AI, one area per prompt, from the feature inventory and the OpenAPI spec | Task A2, `docs/prompts/02-srs-area.md` |
| 1.1 | 2026-12-26 | Review round SRS-R1 applied: 29 findings, 18 accepted, 10 changed, 1 rejected. New: FR-AUTH-16..18, FR-CAT-15, FR-CAT-16, FR-CON-06, FR-ADM-09, FR-ADM-10, API-21, API-22, NFR-15, priority rule (3.0), section 7 (differences). Rewritten: FR-AUTH-03, FR-AUTH-13, FR-CAT-03, FR-CART-05, FR-ACC-07, API-03, API-12..20, NFR-01, NFR-04, NFR-06, NFR-07. Priority lowered to P2: FR-CAT-07, FR-ACC-02, FR-ACC-03. Open questions Q27 to Q47 added | Task A3, `docs/00-ai-review-log.md` (SRS-R1) |
| 1.2 | 2026-12-26 | Verification in the live app (task A7): 70 items checked. All 16 `<TBD-A7>` values filled in. 62 requirements rewritten with what was seen; a `[verify]` tag stays only where a check was not possible. 31 new differences (D21 to D51); every difference now has a class (possible defect or SRS gap). FR-AUTH-13 raised from P3 to P1: it decides who can take over an account (priority rule b). Requirement text changed to the observed behaviour (SRS gaps): FR-AUTH-01, FR-CAT-08, FR-CART-05, FR-CART-08, FR-CHK-04, FR-ACC-09, API-21, NFR-15. Open questions reduced from 47 to 14 (Q48 to Q50 are new) | Task A7, `docs/evidence/a7-verification.md` |
| 1.3 | 2026-12-26 | Three corrections from review round DESIGN-R1, no requirement added or removed. (1) NFR-12: the 500 on `GET /users/refresh` with no token is not "outside the journey"; the app makes that call on every page load of a guest, so NFR-12 fails on the normal version until D24 is fixed. (2) Section 2.2 and Q26: a reset of the demo database was seen at 12:00:19 UTC, 1 hour after the one at 11:00:17. (3) New open question Q51 on order status transitions | Round DESIGN-R1, finding 16, and `docs/evidence/reset-observed.txt` |
| 1.4 | 2026-12-26 | Two corrections from review round STRATEGY-R1, no requirement added or removed. (1) FR-AUTH-13 and D15: checked on a throwaway user that after a reset request the value the spec publishes logs in (old password 401, published value 200). (2) Q45 now also names the `[verify]` of API-03 on a first name of exactly 40 characters | Round STRATEGY-R1, findings 11 and 24, and `docs/evidence/reset-password-check-output.txt` |
| 1.5 | 2026-12-26 | Two differences found while automating (task B6), no requirement added or removed. NFR-08: the first axe scans of Home and Login report 3 rules of impact serious or critical (possible defect D53). FR-AUTH-12: choosing "Sign out" in the user menu sends no `GET /users/logout`; the token is only removed from the browser and still answers 200 on `GET /users/me` (seen 2 times on a throwaway customer, 15:30 and 15:33 UTC). Recorded as possible defect D52; the criterion is unchanged | Task B6, `tests/ui/auth.ui.spec.js` |

## 1. Introduction

### 1.1 Purpose

This document states what the Toolshop web application must do and how well, so that testers can derive acceptance criteria, test cases and automated tests from it. It is reverse-engineered: there is no product owner, so the live application and its API specification are the sources, and anything that could not be observed is an assumption marked `[verify]`.

### 1.2 Scope

| In scope | Out of scope, with the reason |
| ----- | ----- |
| Web UI at https://practicesoftwaretesting.com (normal version) | The buggy version, except for defect hunting in task B9 |
| REST API at https://api.practicesoftwaretesting.com | Mobile apps: none exist |
| Guest, customer and admin behaviour | "Sign in with Google": a third-party identity provider that needs a real Google account |
| Registration, login, catalog, product details, cart, checkout, my account, contact, admin | Two-factor authentication (TOTP): switching it on for the test account would stop every automated login, and no requirement of the main journey depends on it |
| Non-functional: performance, security, accessibility, compatibility, localisation | Admin settings (payment endpoint, geolocation, CO₂ and eco-badge switches): they are global, so changing them would change the app for everyone using the shared demo |
| | The chat widget, the live shop activity widget (`GET /sales-stream`) and the promotional banners |
| | Real payment processing (payments are simulated), email delivery, PDF rendering quality |
| | Stock levels and what happens when two customers order the last item: a customer cannot see or set stock, and changing a seeded product's stock would change other people's data |

### 1.3 Glossary

| Term | Meaning |
| ----- | ----- |
| Guest | A visitor who is not signed in |
| Customer | A registered user with the role `user` |
| Admin | A user with the role `admin` |
| Cart | A server-side basket identified by a cart ID; it does not need a signed-in user |
| Invoice | The record of a placed order; "order" and "invoice" mean the same thing in this app |
| Favourite | A product a customer has saved to a personal list |
| ULID | The 26-character ID format used for every record |
| Toast | A short message that appears in the top-right corner and disappears by itself |
| Throwaway account | A user that a test registers for itself and deletes afterwards |
| `[verify]` | Not confirmed in the live app. In v1.2 a tag stays only where task A7 could not check the item; the reason is in section 6.2 or next to the tag |
| `<TBD-A7>` | An exact text or value that was not known in v1.1. None is left in v1.2 |

### 1.4 References

| Ref | Document |
| ----- | ----- |
| R1 | `docs/evidence/feature-inventory.md` — what was seen in the live app on 2026-12-26 |
| R2 | `docs/evidence/openapi.json` — Toolshop API 5.0.0, OpenAPI 3.2.0, 88 operations |
| R3 | `docs/evidence/api-probe-run1.txt`, `api-probe-run2.txt` — raw API answers |
| R4 | `docs/evidence/ui-dump-*.txt` and `docs/evidence/screens/` — raw UI observations |
| R5 | `docs/04-interfaces.md` — interface IDs (IF-xx); interfaces are specified there, not here |
| R6 | `docs/evidence/a7-verification.md` — the 70 checks of task A7 (V01 to V70) with their evidence files and screenshots |

## 2. Overall description

### 2.1 User classes

| Class | Can do | Cannot do |
| ----- | ----- | ----- |
| Guest | Browse, search, filter, sort, view products, fill a cart, send a contact message, register, log in | Place an order through the UI (see API-21 for the guest-checkout endpoint), keep favourites, open `/account` or `/admin` |
| Customer | Everything a guest can, plus checkout, favourites, profile, invoices, messages | Open `/admin`, read or change other users' data |
| Admin | Manage brands, categories, products, orders, users and messages; view reports | Open the customer account pages (FR-AUTH-18) |

### 2.2 Environment

- Single-page application (Angular 20) served over HTTPS, talking to a JSON REST API with JWT bearer tokens.
- Supported browsers for this project: current Chromium, Firefox and WebKit on desktop, viewport 1366 × 900.
- The environment is a shared public demo. Its database is reset on a schedule that is not published. Two resets were seen on 2026-12-26, at 11:00:17 and 12:00:19 UTC, so the reset appears to run every hour shortly after the full hour `[verify: 2 observations]`; after the second one the project account, its invoices and another user's product were gone (`docs/evidence/reset-observed.txt`). Other people use the demo at the same time: a product made by another user appeared in the catalog during this project (D51), and all users together placed 20 orders in the 42 minutes after a reset.

### 2.3 Constraints

- No access to the source code, the database or the server logs: black-box testing only.
- Tests may create data only through the public UI and API, and must remove what they create where an endpoint allows it.
- The shared demo accounts must not be changed or locked. 3 failed logins lock an account (FR-AUTH-11), so negative login tests use a throwaway user or an email that does not exist.
- **Forgot password must never be submitted for a real account.** The spec says the endpoint "actually sets the password to `welcome02`", and task A7 confirmed that the old password stops working at once (D15). It may be submitted only for an unknown email or for a throwaway account.
- No email inbox is available, so nothing that depends on reading an email can be checked.
- Performance checks must stay small: the environment is shared, so no load test is run against it.

### 2.4 Assumptions

Every assumption of v1.1 was checked in task A7 (`docs/evidence/a7-verification.md`). What could not be checked is listed in section 6.2.

## 3. Functional requirements

### 3.0 Priority rule

| Priority | Rule |
| ----- | ----- |
| **P1** — must work for release | (a) a step of the main journey: register → log in → find a product → cart → checkout → invoice, including the negative case that guards the step; or (b) access control: who may reach an account or another user's data |
| **P2** — important | Other behaviour a customer or admin uses often, hardening controls, and alternatives to a P1 step (other sort orders, other payment methods) |
| **P3** — nice to have | Convenience, cosmetic and rarely used behaviour |

### 3.1 Registration and login (AUTH)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-AUTH-01 | A guest can register a customer account | P1 | Given all 12 fields are valid, when Register is clicked, then `POST /users/register` returns 201 and the browser shows `/auth/login` with an empty login form; the customer is not signed in yet; the new email and password can log in. (No confirmation message is shown, D49) | Screen: Register; API: POST /users/register; checked: V01 |
| FR-AUTH-02 | The registration form rejects empty required fields | P1 | When Register is clicked with all fields empty, then each of these messages is shown and no request is sent: "First name is required", "Last name is required", "Date of Birth is required", "Country is required", "Postcode is required", "House number is required", "Street is required", "City is required", "State is required", "Phone is required.", "Email is required", "Password is required". (The API itself requires only 4 fields, see API-03 and D19) | Screen: Register |
| FR-AUTH-03 | Registration enforces the password policy | P1 | A password is accepted only if it has at least 8 characters, 1 uppercase letter, 1 lowercase letter, 1 digit and 1 symbol. API: 7 characters → 422 "The password field must be at least 8 characters."; no symbol → 422 "The password field must contain at least one symbol."; no uppercase or no lowercase → 422 "The password field must contain at least one uppercase and one lowercase letter."; no digit → 422 "The password field must contain at least one number."; exactly 8 characters with all 4 kinds → 201. UI: the form's error message states the same 8-character rule. **Live:** a 7-character password shows "Password must be minimal 6 characters long." (possible defect D1) | API: POST /users/register; Screen: Register; checked: V05, V06 |
| FR-AUTH-04 | Registration rejects a password known from a data leak | P2 | Password `Welcome01!` → 422 "The given password has appeared in a data leak. Please choose a different password." | API: POST /users/register |
| FR-AUTH-05 | Registration enforces the age limits | P2 | Date of birth less than 18 years before today → 422 "Customer must be 18 years old."; exactly 18 years before today → accepted; more than 75 years before today → 422 "Customer must be younger than 75 years old."; a body with no `dob` → 422. The form shows the API message "Customer must be 18 years old." for an under-age date. **Live:** exactly 18 years → 422, accepted from 18 years and 1 day (possible defect D22); 76 to 90 years → 201, rejected at 95 years (possible defect D21); no `dob` → 201 (possible defect D23) | API: POST /users/register; spec: "between 18 and 75 years ago"; checked: V02, V03, V04 |
| FR-AUTH-06 | Registration rejects an email that is already registered | P1 | Registering an existing email → 409 "A customer with this email address already exists."; no second account is created | API: POST /users/register |
| FR-AUTH-07 | Registration rejects a malformed email | P2 | The form shows "Email format is invalid" for `not-an-email` and sends no request. The API answers 422 with the key `email` and creates no account for an email with no "@", with "@@", with a space, or with no domain. **Live:** the API accepts all 4 forms with 201 (possible defect D2) | Screen: Register; spec: `format: email`; checked: V07 |
| FR-AUTH-08 | A customer can log in with email and password | P1 | Given a registered customer, when valid credentials are submitted, then the URL is `/account`, the heading is "My account" and the user menu shows the customer's first and last name | Screen: Login; API: POST /users/login |
| FR-AUTH-09 | Login rejects wrong credentials | P1 | Unknown email or wrong password → the message "Invalid email or password" is shown, the URL stays `/auth/login` and no user menu appears | Screen: Login |
| FR-AUTH-10 | The login form validates its fields before sending | P2 | Both empty → "Email is required" and "Password is required". Email `not-an-email` → "Email format is invalid". Password of 1 character → "Password length is invalid" | Screen: Login |
| FR-AUTH-11 | An account is locked after repeated failed logins | P2 | After 3 failed logins in a row for one account, every further login, also with the correct password, returns 423 `{"error":"Account locked, too many failed attempts. Please contact the administrator."}`; a successful login before that sets `failed_login_attempts` back to 0; an admin who sets `failed_login_attempts` to 0 unlocks the account | API: POST /users/login, PATCH /users/{userId}; checked: V08 |
| FR-AUTH-12 | A signed-in user can sign out | P1 | When "Sign out" is chosen, then the header shows "Sign in", `/account` redirects to `/auth/login`, and the previous token gets 401 on `GET /users/me`. **Live:** the app sends no logout request and the previous token still answers 200 until it expires (possible defect D52) | Screen: user menu; API: GET /users/logout |
| FR-AUTH-13 | A guest can ask for a password reset without putting an account at risk | P1 | Empty email → "Email is required" and no request is sent. The answer is the same whether or not the email is registered (NFR-07), and a password is not changed until the requester has shown that the mailbox is theirs. **Live:** a registered email → 200 `{"success":true}` and the old password stops working at once, and the value the spec publishes then logs in (`reset-password-check-output.txt`); an unknown email → 422 "The selected email is invalid." (possible defects D15 and D5). Only an unknown email or a throwaway account may be used in tests (section 2.3) | Screen: Forgot password; API: POST /users/forgot-password; checked: V10 |
| FR-AUTH-14 | Pages that need a session redirect guests to login | P1 | A guest opening `/account`, `/account/profile`, `/account/invoices`, `/account/favorites`, `/account/messages` or `/admin/dashboard` ends on `/auth/login` | Screen: Login; checked: V11 |
| FR-AUTH-15 | An admin who logs in lands on the admin dashboard | P2 | Given the admin account, when valid credentials are submitted, then the URL is `/admin/dashboard` and the user menu lists Dashboard, Brands, Categories, Products, Orders, Users, Messages, Settings | Screen: Login, Admin dashboard |
| FR-AUTH-16 | A disabled account cannot log in | P2 | For a user whose "Enabled" flag is off, `POST /users/login` with the correct password → 403 `{"error":"Account disabled"}` and no token | API: POST /users/login; Screen: Admin user form ("Enabled"); checked: V09 |
| FR-AUTH-17 | An expired session does not lose the customer's work | P2 | A token is valid for 300 seconds. When a page is loaded with an expired token, the app calls `GET /users/refresh` and continues without showing the login form. When the customer clicks "Confirm" with an expired token, the order is placed after a silent refresh or the customer is told to sign in again; the cart is kept and no order is half-created. **Live:** after 320 idle seconds `POST /invoices` → 401 and the page keeps showing "Payment was successful" with no error (possible defect D50); the cart is kept and no invoice is made | API: GET /users/refresh; checked: V12, V14 |
| FR-AUTH-18 | An admin cannot open the customer account pages | P3 | A signed-in admin opening `/account` ends on `/auth/login` (seen; nobody can say whether this is intended, Q46) | Screen: My account (redirect seen) |

### 3.2 Product catalog (CAT)

The home page always applies two hidden limits: price from 1 to 100 and no rental items. The seeded data has 50 products, 45 of them inside these limits (5 pages). Other users of the demo add products, so no requirement states a fixed count. "All pages" below means all pages of the list the UI shows.

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-CAT-01 | The home page lists products as cards | P1 | The first page shows 9 cards; each has an image, a name, a price in the format `$<number with 2 decimals>` and a CO₂ badge; no card is a rental item and no price is outside 1 to 100 | Screen: Home; API: QUERY /products |
| FR-CAT-02 | The list is paged | P1 | Clicking » on page 1 loads page 2 with a different first product; « is disabled on page 1; » is disabled on the last page | Screen: Home; checked: V19 |
| FR-CAT-03 | A user can search products by name | P1 | Searching "hammer" shows the caption "Searched for: hammer" and a count line "<n> products found for 'hammer'" where n equals the number of cards over all pages; every card's name contains "hammer" in any letter case, and every product whose name contains the term is returned. **Live:** "hammer" does not return "Sledgehammer", while "ham" and "mer" do (possible defect D18) | Screen: Home; API: QUERY /products/search; checked: V20 |
| FR-CAT-04 | A search with no match says so | P2 | Searching "zzzznotfound" shows "There are no products found." and 0 cards | Screen: Home |
| FR-CAT-05 | A search can be reset | P2 | After a search, clicking X clears the search box and the first page of the default list (9 cards) returns | Screen: Home |
| FR-CAT-06 | A user can sort by name | P2 | "Name (A - Z)" orders the names ascending and "Name (Z - A)" descending, across all pages and ignoring letter case | Screen: Home; checked: V23 |
| FR-CAT-07 | A user can sort by price | P2 | "Price (Low - High)" orders prices ascending; "Price (High - Low)" descending; equal prices may appear in any order | Screen: Home |
| FR-CAT-08 | A user can filter by category | P1 | Ticking "Hammer" shows only products whose category is Hammer; ticking a parent category ticks all its sub-categories and shows only their products; unticking restores the list. (The UI sends the sub-category IDs; the API returns 0 products for a parent ID alone, D27) | Screen: Home; API: `by_category`; checked: V21 |
| FR-CAT-09 | A user can filter by brand, combined with category | P2 | Ticking a brand shows only that brand's products; with "Hammer" also ticked, only products that match both are shown | Screen: Home; API: `by_brand` |
| FR-CAT-10 | A user can limit the list to a price range | P2 | With the range set to min–max, every product shown has min ≤ price ≤ max; both limits are inclusive; the default range is 1 to 100 and the scale is 0 to 200 | Screen: Home; API: `between=price,min,max`; checked: V22 |
| FR-CAT-11 | A user can show only eco-friendly products | P3 | Ticking "Show only eco-friendly products" shows only cards with the "ECO" badge | Screen: Home; API: `eco_friendly` |
| FR-CAT-12 | A user can open a category page from the menu | P2 | Categories → Hand Tools opens `/category/hand-tools` with the heading "Category: Hand Tools" and only products of the Hand Tools sub-categories | Screen: Category |
| FR-CAT-13 | A user can see rental items | P3 | Categories → Rentals opens `/rentals` with the heading "Rentals" and only products with `is_rental = true` | Screen: Rentals |
| FR-CAT-14 | Out-of-stock products are marked in the list | P2 | A product with `in_stock = false` shows the label "Out of stock" on its card | Screen: Home; API: `in_stock` |
| FR-CAT-15 | A user can sort by CO₂ rating | P3 | "CO₂ Rating (A - E)" orders the badges from A to E, "CO₂ Rating (E - A)" from E to A | Screen: Home; API: `sort=co2_rating,asc` (not in the spec) |
| FR-CAT-16 | A user can compare products | P3 | Clicking Compare on 2 cards shows a bar "2 product(s) selected" with "Clear All" and "Compare Now"; "Compare Now" opens `/comparison` with the heading "Product Comparison" and both products; "Clear All" removes the bar | Screen: Home, Comparison; checked: V24 |

### 3.3 Product details (PROD)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-PROD-01 | The details page shows the product data | P1 | The page shows the same name and price as `GET /products/{id}` returns, plus the description, the CO₂ badge and a "Specifications" table | Screen: Product details; API: GET /products/{productId} |
| FR-PROD-02 | A user can choose a quantity from 1 to 99 | P2 | The quantity starts at 1; "Increase quantity" adds 1; "Decrease quantity" subtracts 1; at 1 "Decrease quantity" leaves 1 and at 99 "Increase quantity" leaves 99; typing 100 shows 99; typing 0, −1 or 1.5 shows 1 | Screen: Product details (`min=1`, `max=99`); checked: V26 |
| FR-PROD-03 | The page shows related products | P3 | A "Related products" section lists the products returned by `GET /products/{id}/related`; clicking one opens its details page | Screen: Product details |
| FR-PROD-04 | An out-of-stock product cannot be added to the cart from the UI | P1 | For a product with `in_stock = false`, the label "Out of stock" is shown and the "Add to cart" button, the quantity field and both quantity buttons are disabled. (API behaviour: API-12) | Screen: Product details |
| FR-PROD-05 | A customer can add a product to favourites | P2 | Signed in, clicking "Add to favourites" shows "Product added to your favorites list." and the product appears under `/account/favorites` | Screen: Product details |
| FR-PROD-06 | A guest cannot add favourites | P2 | Not signed in, clicking "Add to favourites" shows "Unauthorized, can not add product to your favorite list." and `POST /favorites` returns 401 | Screen: Product details |
| FR-PROD-07 | An unknown product ID does not show a broken page | P3 | Opening `/product/<unknown id>` shows no "Add to cart" button and a visible message that the product was not found. **Live:** the page shows only the heading "Related products" and no message (possible defect D29). The API returns 404 "Requested item not found" | API: GET /products/{productId}; Screen: Product details; checked: V27 |

### 3.4 Cart (CART)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-CART-01 | A user can add a product to the cart | P1 | Clicking "Add to cart" shows "Product added to shopping cart." and the cart badge appears; the badge shows the sum of the quantities of all lines (99 of one product and 1 of another → "100") | Screen: Product details; checked: V29 |
| FR-CART-02 | Adding the same product again increases its quantity | P2 | Adding quantity 1 and then quantity 2 of one product gives one cart line with quantity 3 | API: POST /carts/{id} |
| FR-CART-03 | The cart shows each line and the totals | P1 | Each line shows the product name, quantity, unit price and line total = quantity × unit price; with no discount, the cart total = the sum of the line totals; all amounts have 2 decimals (2 × $14.15 → "$28.30"). Discount rules are open (Q41) | Screen: Cart |
| FR-CART-04 | A user can change a quantity in the cart | P1 | Changing a quantity and leaving the field shows "Product quantity updated." and updates the line total and the cart total | Screen: Cart |
| FR-CART-05 | The cart quantity field accepts only 1 to 99 | P2 | Typing 100 and leaving the field shows 99 and the message "You can order at most 99 of this product."; typing 0 or −1 shows 1, stores quantity 1 and shows "Product quantity updated." (D32). (API limits: API-12) | Screen: Cart (`min=1`, `max=99`); checked: V30 |
| FR-CART-06 | A user can remove a line from the cart | P1 | Clicking the remove button shows "Product deleted." and the line disappears; the total is recalculated | Screen: Cart |
| FR-CART-07 | The cart survives a page reload and a login | P2 | After adding a product, reloading the page keeps the cart content; logging in afterwards keeps it too. (Both seen in `storage-check-output.txt`; a new browser tab has an empty cart because the cart ID is kept per tab) | Screen: header cart badge |
| FR-CART-08 | An empty cart offers no way to check out | P3 | With no items, and also with a cart ID that no longer exists, `/checkout` shows only the 4 step circles: no line, no total and no "Proceed to checkout" button. (The page has no "cart is empty" text, D8) | Screen: Cart; checked: V34 |

### 3.5 Checkout (CHK)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-CHK-01 | A guest must sign in before paying | P1 | At step 2 a guest sees the login form; after a valid login the URL is still `/checkout`, the cart ID and the badge are unchanged, and "Proceed to checkout" continues the flow | Screen: Checkout step 2; checked: V35 |
| FR-CHK-02 | A signed-in customer passes step 2 without logging in again | P1 | Step 2 shows "Hello <first name> <last name>, you are already logged in. You can proceed to checkout." and an enabled "Proceed to checkout" button | Screen: Checkout step 2 |
| FR-CHK-03 | The billing address is required | P1 | "Proceed to checkout" at step 3 is disabled while any of Postal code, House number, Street, City or State is empty, and enabled when all 6 fields are filled. (The API stores 5 fields: the house number is not part of `POST /invoices`; the API rules are in API-13) | Screen: Checkout step 3; checked: V36 |
| FR-CHK-04 | The billing address starts from the profile and is completed by the postcode lookup | P2 | Step 3 opens with the country, postal code, street, city and state of the customer's profile and an empty house number. When country, postal code and house number are filled, the form calls `GET /postcode-lookup` and replaces street, city and state with the answer. (An order is accepted only with that city and state, API-13, D33) | Screen: Checkout step 3; API: GET /postcode-lookup; checked: V37, V38 |
| FR-CHK-05 | The customer can choose one of 5 payment methods | P1 | The list offers exactly: Bank Transfer, Cash on Delivery, Credit Card, Buy Now Pay Later, Gift Card; "Check payment" is disabled until one is chosen | Screen: Checkout step 4 |
| FR-CHK-06 | Each payment method asks for its own details | P2 | Bank Transfer: Bank Name, Account Name, Account Number. Credit Card: Credit Card Number, Expiration Date, CVV, Card Holder Name. Buy Now Pay Later: Monthly Installments (3, 6, 9, 12). Gift Card: Gift Card Number (max 16 characters), Validation Code (max 4 characters). Cash on Delivery: none. "Check payment" stays disabled until the shown fields are filled. **Live:** with Credit Card chosen and all 4 fields empty the button is enabled (possible defect D39) | Screen: Checkout step 4; checked: V43 |
| FR-CHK-07 | Credit card details are validated | P2 | Card number not in the form `dddd-dddd-dddd-dddd` → "Invalid card number format."; expiry not in the form `MM/YYYY` → "Invalid date format. Use MM/YYYY."; expiry not after today → "Expiration date must be in the future."; CVV not 3 or 4 digits → "CVV must be 3 or 4 digits."; a holder name with a digit → no message. In each case "Check payment" is disabled. The API applies the same rules and answers 422 with one message per field (API-19) | Screen: Checkout step 4; API: POST /payment/check; checked: V43, V44 |
| FR-CHK-08 | A valid payment is confirmed | P1 | With Cash on Delivery, clicking "Check payment" shows "Payment was successful" and the button text becomes "Confirm". Choosing another method afterwards needs a new check. **Live:** after a successful check the method can be changed and the button stays "Confirm" (possible defect D39) | Screen: Checkout step 4; checked: V45 |
| FR-CHK-09 | Confirming places the order | P1 | Clicking "Confirm" shows "Thanks for your order! Your invoice number is INV-<4-digit year><6 digits>." and `POST /invoices` returns 201; clicking "Confirm" twice creates 1 order. **Live:** 2 clicks 36 ms apart sent 2 requests and created 2 invoices (possible defect D37) | Screen: Checkout step 4; API: POST /invoices; checked: V42 |
| FR-CHK-10 | A placed order appears in the customer's invoices with the cart total | P1 | The new invoice number is listed under `/account/invoices`; its total equals the cart total shown at step 1 | Screen: Invoices |
| FR-CHK-11 | The cart is empty after an order | P2 | After the confirmation message the cart badge is gone, `sessionStorage` has no `cart_id` and `/checkout` shows no lines | Screen: Checkout; checked: V42 |

### 3.6 My account (ACC)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-ACC-01 | A customer sees an account overview | P2 | `/account` shows the heading "My account" and links to Favorites, Profile, Invoices and Messages; each link opens its page | Screen: My account |
| FR-ACC-02 | A customer can view their profile | P2 | `/account/profile` shows the first name, last name, email, phone, street, postal code, city, state and country that `GET /users/me` returns | Screen: Profile; API: GET /users/me |
| FR-ACC-03 | A customer can update their profile | P2 | Changing a field and clicking "Update Profile" shows "Your profile is successfully updated!"; after a reload the new value is shown. API: an empty first name → 422 "The first name field is required."; a first name of 41 characters → 422 "The first name field must not be greater than 40 characters."; a last name of 21 characters → 422; a phone of 25 characters → 422; an email that another account already uses → 409 and no change. **Live:** the duplicate email → 403 with the raw database error text (possible defect D25) | Screen: Profile; API: PUT /users/{userId}; checked: V48 |
| FR-ACC-04 | Changing the password needs the current password | P1 | With a wrong current password, "Change Password" shows "Your current password does not matches with the password." (API: 400) and the old password still logs in. With all three fields empty, a required-field message is shown. **Live:** the same "current password" message (possible defect D14) | Screen: Profile; API: POST /users/change-password; checked: V16, V17 |
| FR-ACC-05 | A customer can change their password | P2 | With the right current password and a new password that meets FR-AUTH-03 entered twice, the API answers 200 `{"success":true}`; the old password no longer logs in (401) and the new one does (200); a confirmation that differs → 422 "The new password field confirmation does not match."; a new password that breaks FR-AUTH-03 → 422. (A token issued before the change keeps working until it expires, D26) | Screen: Profile; API: POST /users/change-password; checked: V16, V18 |
| FR-ACC-06 | A customer can see and remove favourites | P2 | `/account/favorites` lists each favourite with name and description; clicking delete removes it from the list and `DELETE /favorites/{id}` returns 204 | Screen: Favorites |
| FR-ACC-07 | A customer sees a list of their invoices | P1 | `/account/invoices` lists one row per invoice of the customer with Invoice Number, Billing Address, Invoice Date and Total, and a "Details" link. (Ownership is specified in API-14) | Screen: Invoices; API: GET /invoices |
| FR-ACC-08 | A customer can open an invoice | P2 | "Details" shows the invoice number, date, total, billing address, payment method and one line per product with quantity, price and line total | Screen: Invoice details |
| FR-ACC-09 | A customer can download an invoice as PDF | P3 | "Download PDF" is disabled while `GET /invoices/{invoice_number}/download-pdf-status` answers `NOT_INITIATED` (400) or `INITIATED` (200), and enabled when it answers `{"status":"COMPLETED"}`; `GET /invoices/{invoice_number}/download-pdf` then returns a file of type `application/pdf`. The PDF is ready within 6 minutes of the order `[verify: seen not ready after 60 seconds and ready after 6 minutes; the exact time is not known]` (D48) | Screen: Invoice details; API: GET /invoices/{invoice_number}/download-pdf; checked: V47, V51 |
| FR-ACC-10 | A customer can see the messages they sent | P3 | `/account/messages` lists the customer's contact messages with the columns Subject, Message, Status, Date and a "Details" link; "Details" shows a "Replies" section with a Message field and a "Reply" button | Screen: Messages; checked: V55 |

### 3.7 Contact (CON)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-CON-01 | A guest can send a contact message | P2 | With first name, last name, a valid email, a subject and a message of 50 to 250 characters, clicking Send shows "Thanks for your message! We will contact you shortly.", hides the form, and `POST /messages` returns 200 `[verify: the text was seen as a signed-in customer, not as a guest]` | Screen: Contact; API: POST /messages; checked: V56 |
| FR-CON-02 | The contact form rejects empty required fields | P2 | Clicking Send on an empty form shows "First name is required", "Last name is required", "Email is required", "Subject is required", "Message is required" | Screen: Contact |
| FR-CON-03 | The contact form limits the message length | P2 | 49 characters → "Message must be minimal 50 characters" and no request; 50 characters → accepted `[verify: 52 characters was tried]`; 250 characters → accepted `[verify]`; 251 characters → a message that names the 250-character limit, and no request. **Live:** with 251 characters Send does nothing and shows no message (possible defect D46). (API limits: API-17) | Screen: Contact; spec: `maxLength: 250`; checked: V56 |
| FR-CON-04 | A signed-in customer does not re-enter name and email | P3 | Signed in, the form shows only Subject, Message and Attachment; the stored message carries the customer's user ID and full name | Screen: Contact; checked: V56 |
| FR-CON-05 | A sent message reaches the admin | P2 | A sent message appears in `/admin/messages` with the sender's name, the subject and the status "NEW" | Screen: Admin messages |
| FR-CON-06 | A message can carry an attachment | P3 | The form has a file field "Attachment" with the hint "Only files with the txt extension are allowed, and files must be 0kb."; a file that is not empty → "File should be empty." and nothing is sent; an empty `.txt` file is sent with `POST /messages/{messageId}/attach-file` → 200 `{"success":true}`. A file with another extension is rejected `[verify: only a non-empty .pdf was tried, and it got the "empty" message]` | Screen: Contact; API: POST /messages/{messageId}/attach-file; checked: V57 |

### 3.8 Administration (ADM)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-ADM-01 | Only an admin can open the admin pages | P1 | A guest opening `/admin/dashboard`, `/admin/users`, `/admin/orders` or `/admin/brands` ends on `/auth/login`; a customer opening `/admin/dashboard`, `/admin/users` or `/admin/orders` ends on `/auth/login` and stays signed in; an admin sees the page | Screen: Admin; checked: V11, V58 |
| FR-ADM-02 | The dashboard shows the latest orders | P2 | `/admin/dashboard` shows a table with Invoice Number, Billing Address, Invoice Date, Status and Total for orders with status AWAITING_FULFILLMENT. (An order leaves this status by itself within minutes, D48) | Screen: Admin dashboard |
| FR-ADM-03 | An admin can manage brands | P2 | The list shows Id, Name, Slug. "Add Brand" with empty fields shows "Name is required" and "Slug is required". A new brand with a unique slug shows "Brand saved!" and appears in the list; a slug that already exists → 409 "A brand already exists with this slug."; renaming a brand shows "Brand saved!" and the list shows the new name; deleting a brand without products shows "Brand deleted." and removes the row; a brand that still has products cannot be deleted (409 in the spec) `[verify: not executed, it would risk shared data]` | Screen: Admin brands; checked: V59 |
| FR-ADM-04 | An admin can manage products | P2 | The list shows Id, Name, Stock, Price with 9 rows per page and a search. A product can be added with name, description, stock, price, brand, category and image `[verify]` | Screen: Admin products |
| FR-ADM-05 | An admin can change an order's status | P2 | The order details offer AWAITING_FULFILLMENT, ON_HOLD, AWAITING_SHIPMENT, SHIPPED, COMPLETED; choosing one and clicking "Update status" shows "Status updated!" and the value is still shown after a reload. The status also changes without an admin: from AWAITING_FULFILLMENT to AWAITING_SHIPMENT within about 6 minutes of the order (D48). (Cosmetic: the date field is labelled "Invoice Number", D13) | Screen: Admin order details; checked: V47, V60 |
| FR-ADM-06 | An admin can list and search users | P2 | `/admin/users` lists Id, Name, Email with 15 rows per page; searching a name shows only matching users | Screen: Admin users; API: GET /users/search |
| FR-ADM-07 | An admin can read contact messages | P3 | `/admin/messages` lists Name, Subject, Status, Date; "Details" opens the message and allows a reply `[verify]` | Screen: Admin messages |
| FR-ADM-08 | An admin can view sales reports | P3 | Reports → Statistics shows tables for best-selling categories, most purchased products and customers by country | Screen: Admin reports |
| FR-ADM-09 | An admin can manage categories | P3 | The list shows Id, Parent_id, Name, Slug. A category can be added with an optional parent, a name and a slug `[verify]`, renamed `[verify]` and deleted when it has no products `[verify]` | Screen: Admin categories |
| FR-ADM-10 | An admin can add, edit and delete users | P2 | "Add User" has First Name, Last Name, Date of birth, Street, Postal code, City, State, Country, Phone, Email, Enabled, Failed login attempts, Password; saving a valid user makes it appear in the list `[verify]`; Delete removes a user (`DELETE /users/{id}` → 204, seen). The password field of this form is masked `[verify]` (seen: plain text, difference D16) | Screen: Admin users |

## 4. API requirements

Base URL `https://api.practicesoftwaretesting.com`. Bodies are JSON. Protected endpoints need `Authorization: Bearer <token>`. Where the spec and the live API differ, the live behaviour is used and the difference is listed in section 7.2.

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| API-01 | Login issues a bearer token | P1 | `POST /users/login` with valid credentials → 200 with `access_token` (non-empty string), `token_type` = "bearer", `expires_in` = 300 | API: POST /users/login |
| API-02 | Login rejects invalid credentials | P1 | Unknown email or wrong password → 401 `{"error":"Unauthorized"}`; empty body → 401 `{"error":"Invalid login request"}`; no token in the answer | API: POST /users/login |
| API-03 | Registration validates and creates a user | P1 | Valid body → 201 with `id`, `first_name`, `last_name`, `email`, `address`; no `password` field in the answer. Required fields are `first_name`, `last_name`, `email`, `password`: an empty body → 422 with exactly these 4 keys, each "The <field> field is required." Duplicate email → 409. Length limits: first name 40 characters accepted `[verify]`, 41 → 422 "The first name field must not be greater than 40 characters."; last name 20, phone 24, street 70, city 40, state 40, country 40, postal code 10, house number 10, email 256 characters `[verify, from the spec]` | API: POST /users/register |
| API-04 | Protected endpoints reject requests without a valid token | P1 | `GET /users/me`, `GET /invoices`, `GET /favorites`, `POST /favorites`, `GET /messages` with no token or a malformed token → 401 `{"message":"Unauthorized"}` | API: security `apiAuth` |
| API-05 | Admin endpoints reject a customer token | P1 | `GET /users`, `GET /reports/total-sales-of-years` with a customer token → 403 `{"message":"Forbidden"}` | API: GET /users, GET /reports/* |
| API-06 | A token can be refreshed and expires | P2 | `GET /users/refresh` → 200 with a new `access_token`; the old token then gets 401, and a refresh with the old token → 401 `{"message":"Token is not valid"}`. A token gets 200 at 290 seconds and 401 at 310 seconds; a refresh with that expired token still → 200 with a new token. A refresh with no token or a malformed token → 401. **Live:** 500 "Server Error" (possible defect D24). Two logins of one account get independent tokens | API: GET /users/refresh; checked: V12, V13, V68 |
| API-07 | Logout invalidates the token | P1 | `GET /users/logout` → 200 `{"message":"Successfully logged out"}`; the same token then gets 401 on `GET /users/me` | API: GET /users/logout |
| API-08 | The product list is paged | P1 | `GET /products` → 200 with `current_page`, `data`, `from`, `to`, `per_page` = 9, `total`, `last_page` = ceil(total / 9); `?page=2` returns the next 9; a page beyond `last_page` → 200 with an empty `data`. (The UI sends `"page":"0"` for the first page and gets `current_page` 1, difference D11) | API: GET /products |
| API-09 | The product list can be filtered and sorted | P2 | `by_category` (sub-category IDs; a parent ID alone returns 0 products, D27), `by_brand`, `between=price,<min>,<max>` (both limits inclusive), `is_rental`, `sort=<name or price>,<asc or desc>` each restrict or order `data` as named, across all pages. An unknown `sort` value or a `page` that is not a number → 200 with the first page of the default list (D28). `GET /products/search?q=<text>`: every returned name contains the text in any letter case, and every product whose name contains it is returned (**live:** D18); an empty or missing `q` → 200 with 0 products. The same filters work with the `QUERY` method and a JSON body | API: GET and QUERY /products, /products/search; checked: V20 to V23, V25, V67 |
| API-10 | A product can be read by ID | P1 | `GET /products/{id}` → 200 with `id`, `name`, `description`, `price` (number), `in_stock` (boolean), `brand`, `category`, `product_image`; unknown ID → 404 `{"message":"Requested item not found"}` | API: GET /products/{productId} |
| API-11 | A cart can be created, filled, changed and deleted | P1 | `POST /carts` → 201 with `id`. `POST /carts/{id}` with `product_id` and `quantity` → 200 `{"result":"item added or updated"}`. `GET /carts/{id}` → 200 with `cart_items[]` holding `quantity`, `product_id`, `product`. `PUT /carts/{id}/product/quantity` → 200. `DELETE /carts/{id}/product/{productId}` → 204. `DELETE /carts/{id}` → 204, then `GET` → 404. No token is needed (see Q36) | API: /carts |
| API-12 | The cart validates its input | P2 | Quantity 0 or −1 → 422 "The quantity field must be at least 1."; quantity 1 and 99 → 200; quantity 100 → 422 "The quantity field must not be greater than 99."; quantity 1.5 or text → 422 "The quantity field must be an integer."; missing quantity → 422 "The quantity field is required."; unknown product → 422 "The selected product id is invalid."; unknown cart → 404 (`GET`: "Requested item not found"; `POST`: "Cart not found"). The stored quantity of a line never exceeds 99, and a product with `in_stock = false` → 422. **Live:** adding 99 and then 1 of the same product stores 100 (possible defect D30); an out-of-stock product → 200 (possible defect D31) | API: /carts; checked: V31, V32, V33 |
| API-13 | An order can be placed from a cart | P1 | `POST /invoices` with a token, a `cart_id` holding at least 1 item, `billing_street`, `billing_city`, `billing_state`, `billing_country`, `billing_postal_code`, a `payment_method` and `payment_details`, where city and state are the values `GET /postcode-lookup` returns for that country and postal code (D33) → 201 with `id`, `invoice_number` matching `INV-\d{10}`, `user_id` = the caller, and `subtotal` = `total` = the sum of quantity × price when there is no discount (2 × 14.15 → 28.3). Without a token → 401. Missing `cart_id`, `billing_street`, `billing_city`, `billing_country`, `payment_method` or `payment_details` → 422 naming the field; a `payment_method` outside the 5 values → 422 "The selected payment method is invalid."; a city or state that does not match the lookup → 422 "The billing_country does not match the entered address. The city does not belong to the selected country."; an unknown `cart_id` → 404. Missing `billing_postal_code` or `billing_state`, an empty cart, and a cart that was already ordered → 4xx. A request that is refused leaves no invoice behind. **Live:** no postal code or no state → 201 (possible defect D34); an empty cart → 201 with total 0 (possible defect D35); the same cart twice → 2 invoices (possible defect D37); an unknown cart (404) and a credit card with empty details (500) each leave an invoice without payment behind (possible defect D36) | API: POST /invoices; checked: V38 to V42 |
| API-14 | A customer can read only their own invoices | P1 | `GET /invoices` with a customer token lists only invoices whose `user_id` is the caller. `GET /invoices/{id}` for another customer's invoice → 404 `{"message":"Requested item not found"}`; without a token → 401. `GET /invoices/{invoice_number}/download-pdf` and `/download-pdf-status` for another customer's invoice → 403 or 404 and no file. **Live:** another customer gets 200 and the PDF (possible defect D41). In the same test the owner reads the invoice with 200 (positive control) | API: GET /invoices, GET /invoices/{invoiceId}, GET /invoices/{invoice_number}/download-pdf; checked: V50, V51 |
| API-15 | A customer can read and change only their own user record | P1 | `GET /users/{own id}` → 200. `GET /users/{other id}` → 404 `{"error":"You are not authorized to view this user."}` (403 would also be acceptable, D6). `PUT` and `PATCH /users/{other id}` → 403 `{"error":"You can only update your own data."}`; `DELETE /users/{other id}` with a customer token → 403 `{"message":"Forbidden"}`; the other record is unchanged. A `PATCH` of the caller's own `role` does not give admin rights (`GET /users` stays 403). `PUT /users/{own id}` works without a `password` field | API: /users/{userId}; checked: V48, V49 |
| API-16 | Favourites are per customer and unique | P2 | `POST /favorites` → 201 with `id`, `product_id`, `user_id`; the same product again → 409 `{"message":"Duplicate Entry"}`; an unknown product → 422 "The selected product id is invalid."; `GET /favorites` lists only the caller's; `DELETE /favorites/{id}` → 204. `GET` or `DELETE /favorites/{id}` for another customer's favourite → 403 or 404 and the favourite still exists. **Live:** `GET` → 200 with the favourite; `DELETE` → 204 although nothing is deleted (possible defect D42) | API: /favorites; checked: V53 |
| API-17 | A contact message is validated and stored | P2 | `POST /messages` with `subject` and `message` (and `name`, `email` when not signed in) → 200 with `id` and `status` = "NEW"; missing subject or message → 422 "The subject field is required." / "The message field is required."; a message of 251 characters → 422 "The message field must not be greater than 250 characters."; a subject of 121 characters → 422 "The subject field must not be greater than 120 characters."; a message of 49 characters → 422; a guest message without `email` → 422. **Live:** 49 characters → 200 (possible defect D3); no `email` → 200 (possible defect D45). `GET /messages` lists only the caller's messages; `GET /messages/{id}` for another customer's message returns no field of it (seen: 200 with `[]`); without a token → 401 | API: /messages; checked: V54, V56 |
| API-18 | Error answers have a fixed status and body per error class | P2 | Unknown ID → 404 `{"message":"Requested item not found"}`; unsupported method → 405 `{"message":"Method is not allowed for the requested route"}`; no or bad token → 401 `{"message":"Unauthorized"}`; wrong role → 403 `{"message":"Forbidden"}`; every error body is valid JSON. (Login errors use the key `error` and two 422 shapes exist, difference D17) | API: all |
| API-19 | The payment check validates the payment details | P2 | Valid details → 200 `{"message":"Payment was successful"}`. Formats: card number `dddd-dddd-dddd-dddd`, expiry `MM/YYYY` after today, CVV 3 or 4 digits, holder name letters and spaces; bank name letters and spaces, account number digits; gift card number 16 letters or digits, validation code 4 letters or digits. A value outside its format, or a missing detail → 422 with one message per field under `errors["payment_details.<field>"]`. An empty body → 422; a method outside the 5 values → 422; `monthly_installments` other than 3, 6, 9 or 12 → 422. **Live:** these three → 200 (possible defects D4 and D38) | API: POST /payment/check; checked: V44 |
| API-20 | Only an admin can delete catalog and user records | P2 | `DELETE /brands/{id}`, `/categories/{id}`, `/products/{id}`, `/users/{id}` without a token → 401 `{"message":"Unauthorized"}`; with a customer token → 403 `{"message":"Forbidden"}`; with an admin token → 204 (seen for a brand, a category and users; `[verify]` for a product). Deleting a user that is still used → 409 "Seems like this customer is used elsewhere."; deleting a brand or category that is still used → 409 `[verify: not executed, it would risk shared data]` | API: DELETE endpoints; checked: V61 |
| API-21 | Guest checkout through the API creates an order that belongs to no customer | P3 | `POST /invoices/guest` (no token; body as API-13 plus `guest_email`, `guest_first_name`, `guest_last_name`) → 201 with `user_id` null; without `guest_email` → 422 "The guest email field is required."; the invoice is in no customer's list, and `GET /invoices/{id}` for it → 401 without a token and 404 with a customer token | API: POST /invoices/guest; checked: V46 |
| API-22 | Only an admin can create or change catalog records and order status | P1 | `POST`, `PUT` and `PATCH` on `/brands`, `/categories` and `/products`, and `PUT /invoices/{id}/status`, `PUT /messages/{id}/status`, `POST /messages/{id}/reply` for a record of another user: without a token → 401; with a customer token → 403; with an admin token → 2xx. A status outside the list → 422 "The selected status is invalid."; a `status_message` shorter than 5 or longer than 50 characters → 422. **Live:** `POST` and `PUT` on `/brands` and `/categories` succeed without a token (201, 200), and product writes without a token answer 422 or 404 instead of 401 (possible defect D44); any customer token changes the status of any order (possible defect D40) and of any message, and can reply to any message (possible defect D43) | API: write endpoints; checked: V52, V54, V62 |

## 5. Non-functional requirements

| ID | Category | Requirement | Measure |
| ----- | ----- | ----- | ----- |
| NFR-01 | Performance (API) | Catalog reads answer within a time limit | 95th percentile of `GET /products` response time ≤ 2 000 ms over 30 requests sent one after another (no parallel load, section 2.3). Measured in A7: 701 ms. The 2 000 ms target is an assumption: there is no stakeholder to set it |
| NFR-02 | Performance (UI) | The home page becomes usable within a time limit | On Chromium desktop, the first product card is visible ≤ 5 seconds after navigation starts, in 9 of 10 runs `[verify: the target is an assumption]` |
| NFR-03 | Security (transport) | All traffic is encrypted | Every request made by the UI uses `https://`; `http://practicesoftwaretesting.com` and `http://api.practicesoftwaretesting.com` redirect to HTTPS (status 301 or 308). **Live:** the API redirects (301); the UI answers 200 over plain HTTP (possible defect D47) |
| NFR-04 | Security (secrets) | Passwords are never returned or shown | The answers of `POST /users/register`, `POST /users/login`, `GET /users/me` and `GET /users/{id}` contain no `password` field; the password inputs on Login, Register and Profile have `type="password"` until the show button is clicked. (The admin Add User form shows the password as plain text, difference D16, FR-ADM-10) |
| NFR-05 | Security (session) | Sessions are short-lived | `expires_in` = 300 seconds; a token gets 200 at 290 seconds and 401 at 310 seconds; a token that was refreshed or logged out gets 401 at once |
| NFR-06 | Security (access control) | A user can reach only their own data | 0 of the cross-user requests in API-14 (invoice, invoice PDF), API-15 (user record), API-16 (favourite), API-17 (message) and API-22 (order status, message status, message reply) return or change another user's data. **Live:** 5 of them do: invoice PDF (D41), favourite (D42), order status (D40), message status and message reply (D43). Carts are not covered: they have no owner (Q36) |
| NFR-07 | Security (privacy) | The app does not reveal which emails are registered | Login returns the same message for an unknown email and for a wrong password ("Invalid email or password"). Forgot password returns the same status and body for a registered and an unknown email. **Live:** 200 for a registered email and 422 "The selected email is invalid." for an unknown one (possible defect D5) |
| NFR-08 | Accessibility | Key pages have no serious accessibility problems | 0 axe-core violations of impact "critical" or "serious" for WCAG 2.1 A and AA on Home, Login, Register, Product details and Cart. **Live:** Home: `label-content-name-mismatch` (1 element, the language button) and `list` (3 elements in the category filter), both serious; Login: `button-name` (1 element, critical) and `label-content-name-mismatch` (possible defect D53) |
| NFR-09 | Accessibility (forms) | Every form field has a label | 100% of visible inputs on Login, Register, Contact and Checkout have an accessible name (axe rule `label` passes) |
| NFR-10 | Compatibility | The main journey works in three browser engines | All P1 UI tests pass on current Chromium, Firefox and WebKit at 1366 × 900 |
| NFR-11 | Localisation | The UI is offered in 7 languages | The language menu lists DE, EL, EN, ES, FR, NL, TR; choosing DE shows "Kontakt" and "Einloggen" in the header without a reload |
| NFR-12 | Reliability | The main journey causes no server errors | 0 responses with status ≥ 500 during the P1 end-to-end journey (browse → cart → checkout → invoice) when it is completed within 300 seconds. **Live:** every page load of a guest calls `GET /users/refresh` with no token and gets 500 (possible defect D24; 9 of 9 guest pages in the A7 browser run), and the journey starts with guest pages, so this measure is not met on the normal version. A second 500 was seen outside the journey: an order by credit card with empty details (D36) |
| NFR-13 | Data integrity | Money is shown and calculated to the cent | Every price and total has exactly 2 decimals; with no discount, cart total and invoice total equal the sum of quantity × unit price with a difference of 0.00 |
| NFR-14 | Usability (feedback) | Every user action that changes data gives feedback | Add to cart, update quantity, remove line, update profile and place order each show their message from section 3 within 3 seconds `[verify: the target is an assumption]`; an action that fails shows an error message. **Live:** no message when an order fails after the session expired (D50) and when a 251-character contact message is sent (D46) |
| NFR-15 | Usability (navigation) | An unknown address does not leave the user on a broken page | Opening a URL that matches no route ends on the home page `/` with the product list. (No "not found" page exists, D9) |

## 6. Open questions

### 6.1 Answered in task A7

The record of each check, with its evidence, is `docs/evidence/a7-verification.md` (items V01 to V70).

| Question | Answered by | Question | Answered by | Question | Answered by |
| ----- | ----- | ----- | ----- | ----- | ----- |
| Q1 | V01 | Q16 | V16, V18 | Q32 | V23 |
| Q2 | V02, V03 | Q17 | V47 | Q33 | V24 |
| Q3 | V07 | Q18 | V55 | Q35 | V09 |
| Q4 | V08 | Q21 | V12, V13 | Q37 | V14 |
| Q5 | V10 | Q22 | V49 to V54 | Q38 | V31, V32 |
| Q6 | V19 | Q23 | V44 | Q39 | V11, V58 |
| Q7 | V21 | Q27 | V04 | Q40 | V29 |
| Q8 | V26, V30 | Q28 | V05 | Q42 | V38 to V42 |
| Q9 | V27 | Q29 | V06 | Q43 | V46 |
| Q10 | V35 | Q30 | V20 | Q44 | V52, V54, V62 |
| Q11 | V34 | Q31 | V22 | Q15 | V42 |
| Q12 | V36 | Q13 | V37, V38 | Q14 | V43, V44 |

### 6.2 Still open

| # | Question | Requirement | Why it is still open |
| - | ----- | ----- | ----- |
| Q19 | Are exactly 50 and exactly 250 characters accepted by the contact form? Does a guest see the same success text? | FR-CON-01, FR-CON-03 | A sent message cannot be deleted; the two limits are tried once by the automated boundary tests |
| Q20 | Do product, category and user create and edit work in the admin UI, and can an admin reply to a message? | FR-ADM-04, FR-ADM-07, FR-ADM-09, FR-ADM-10 | Only brands and order status were tried in the UI |
| Q24 | Is a brand or category that still has products refused with 409 on delete? | FR-ADM-03, API-20 | Not executed: a wrong answer would delete shared demo data |
| Q25 | Are the time targets right: 2 000 ms (NFR-01), 5 seconds (NFR-02), 3 seconds (NFR-14)? | NFR-01, NFR-02, NFR-14 | No stakeholder |
| Q26 | On what schedule is the demo database reset? | Section 2.2 | Partly answered: resets seen at 11:00:17 and 12:00:19 UTC on 2026-12-26 (`reset-observed.txt`). Whether it is every hour on every day needs more observations (execution report, task B8) |
| Q34 | Is an empty file with an extension other than `.txt` refused, and with which message? | FR-CON-06 | Only non-empty files of another type were tried |
| Q36 | Is it intended that anyone who knows a cart ID can read, change and delete the cart without a token? | API-11, NFR-06 | A design question; kept as a risk |
| Q41 | When do `additional_discount_percentage`, `discount_percentage`, the eco discount and the location offer change a total? | FR-CART-03, API-13, NFR-13 | No cart or product with a discount was found |
| Q45 | Are the other length limits of the spec enforced (street 70, city 40, state 40, country 40, postal code 10, house number 10, email 256 characters), and is a first name of exactly 40 characters accepted at registration? | API-03 | Only first name, last name and phone were tried |
| Q46 | Is the redirect of an admin away from `/account` intended? Is a silent redirect the intended answer to an unknown URL? | FR-AUTH-18, NFR-15 | No stakeholder |
| Q47 | Is the admin Add User password meant to be visible? | FR-ADM-10, NFR-04 | D16; no stakeholder |
| Q48 | How long after an order is the PDF ready, and what moves an order to AWAITING_SHIPMENT? | FR-ACC-09, FR-ADM-05 | Seen: between 1 and 6 minutes; the trigger is not visible from outside |
| Q49 | What is the search rule? | FR-CAT-03, API-09 | "ham" and "mer" find "Sledgehammer", "hammer" and "edge" do not; no rule explains all four |
| Q50 | Is the rule "city and state must come from the postcode lookup" intended for real customers? | FR-CHK-04, API-13 | A real address is refused; the lookup invents its answers |
| Q51 | Is any change from one order status to another forbidden? | FR-ADM-05, API-22 | ON_HOLD, COMPLETED and SHIPPED were set freely (V52, V60); no rule is documented, so no test assumes a forbidden transition |

## 7. Differences

Each difference was checked in task A7 and given a class. The classes are a draft by the AI and are confirmed by me in `docs/00-ai-review-log.md`.

- **Possible defect**: the app breaks a rule stated by the API spec, by the app's own text, or by a security or data-integrity requirement. The requirement keeps the expected behaviour and names the difference; a test for it is expected to fail on the normal version.
- **SRS gap**: the SRS said nothing, or assumed something with no source. The requirement now describes what the app does.
- **Explained**: an earlier observation that turned out to be caused by other differences.

### 7.1 Between the UI, the API and the expected behaviour

| # | Difference | Requirement | Class | Checked |
| - | ----- | ----- | ----- | ----- |
| D1 | Register: help text says 8 characters, error text says "minimal 6 characters", the API enforces 8 | FR-AUTH-03 | Possible defect | V06 |
| D2 | `POST /users/register` accepts malformed emails (no "@", "@@", a space, no domain) with 201 | FR-AUTH-07 | Possible defect | V07 |
| D3 | Contact: the UI needs 50 characters, the API accepts 49 | FR-CON-03, API-17 | Possible defect | A2 probe |
| D4 | `POST /payment/check` with an empty body returns 200 "Payment was successful" | API-19 | Possible defect | V44 |
| D5 | Forgot password tells a guest whether an email is registered (200 or 422) | NFR-07, FR-AUTH-13 | Possible defect | V10 |
| D6 | Another user's record: 404 with an authorisation text, where 403 is the usual answer | API-15 | SRS gap | V49 |
| D7 | Checkout billing: the postcode lookup replaces the profile's street, city and state | FR-CHK-04 | Explained by D33 | V37 |
| D8 | The empty cart page shows no text and no button | FR-CART-08 | SRS gap | V34 |
| D9 | An unknown URL redirects to the home page with no message | NFR-15 | SRS gap | V65 |
| D10 | The brief's spec URL `/docs/api-docs.json` returns 404; the spec is at `/docs` | — (documentation) | Documentation | A2 |
| D11 | The UI lists products with the method `QUERY` and sends `"page":"0"`; the API answers `current_page` 1 | API-08, API-09 | SRS gap | V67 |
| D12 | Session longer than 300 seconds: `GET /users/refresh` → 500, `POST /invoices` → 422 | FR-AUTH-17, NFR-12 | Explained by D24, D33 and D50 | V13, V14, V38 |
| D13 | Admin order details: the date field is labelled "Invoice Number" | FR-ADM-05 | Possible defect | A2 |
| D14 | Change Password with empty fields shows "Your current password does not matches with the password." (API: 400) | FR-ACC-04 | Possible defect | V17 |
| D15 | Forgot password for a registered email changes the password at once: the old password stops working (401) and the fixed value the spec publishes logs in (200) | FR-AUTH-13 | Possible defect | V10; `reset-password-check-output.txt` |
| D16 | Admin Add User shows the password field as plain text | FR-ADM-10, NFR-04 | Possible defect | A2 |
| D17 | Error bodies are not uniform: key `error` or `message`; two shapes of 422 body; two texts for an unknown cart | API-18 | SRS gap | V33 |
| D18 | Search: "hammer" returns 7 products without "Sledgehammer"; "ham" and "mer" return it; "edge" returns nothing | FR-CAT-03, API-09 | Possible defect | V20 |
| D19 | The registration form requires 12 fields, the API only 4 | FR-AUTH-02, API-03 | SRS gap | V04 |
| D20 | The spec lists no token for create and update of brands, categories and products | API-22 | Possible defect (see D44) | V62 |
| D21 | Age limit: 76 to 90 years are accepted although the message says "younger than 75"; refused at 95 | FR-AUTH-05 | Possible defect | V03 |
| D22 | A customer who is exactly 18 years old today is refused; accepted from 18 years and 1 day | FR-AUTH-05 | Possible defect | V02 |
| D23 | Registration without `dob` → 201: the age rule is skipped | FR-AUTH-05, API-03 | Possible defect | V04 |
| D24 | `GET /users/refresh` with no token or a malformed token → 500 "Server Error" | API-06, API-18, NFR-12 | Possible defect | V13 |
| D25 | Profile update with another account's email → 403 with the raw database error (host, database name, SQL statement) instead of 409 | FR-ACC-03, API-18 | Possible defect | V48 |
| D26 | A token issued before a password change keeps working until it expires | FR-ACC-05 | SRS gap | V18 |
| D27 | `by_category=<parent ID>` returns 0 products; the UI sends the sub-category IDs instead | FR-CAT-08, API-09 | SRS gap | V21 |
| D28 | An unknown `sort` value or a non-numeric `page` → 200 with the default list, not 422 | API-09 | SRS gap | V25 |
| D29 | An unknown product URL shows an empty details page with only "Related products" | FR-PROD-07 | Possible defect | V27 |
| D30 | Cart API: 99 and then 1 of the same product → quantity 100 is stored (a single 100 → 422) | API-12 | Possible defect | V31 |
| D31 | Cart API accepts an out-of-stock product (200) | API-12, FR-PROD-04 | Possible defect | V32 |
| D32 | Cart page: a typed 0 or −1 is changed to 1 and saved | FR-CART-05 | SRS gap | V30 |
| D33 | `POST /invoices` accepts only the city and state that `GET /postcode-lookup` returns; real addresses (Dhaka, Amsterdam, New York) → 422 | FR-CHK-04, API-13 | SRS gap | V38 |
| D34 | `POST /invoices` without `billing_postal_code` or without `billing_state` → 201 | API-13, FR-CHK-03 | Possible defect | V39 |
| D35 | `POST /invoices` with an empty cart → 201: invoice with 0 lines and total 0 | API-13 | Possible defect | V40 |
| D36 | Refused orders leave invoices behind: unknown cart → 404, credit card with empty details → 500, and each time an invoice without payment exists afterwards | API-13, NFR-12 | Possible defect | V41 |
| D37 | The same cart can be ordered twice: API 201 and 201; UI 2 clicks on "Confirm" → 2 invoices | FR-CHK-09, API-13 | Possible defect | V42 |
| D38 | Payment check accepts an unknown method and 0, 1, 7 or 13 installments (200) | API-19 | Possible defect | V44 |
| D39 | Credit Card with empty fields: "Check payment" is enabled; after a successful check the method can be changed and "Confirm" stays | FR-CHK-06, FR-CHK-08 | Possible defect | V43, V45 |
| D40 | Any customer can change the status of any order, also of their own (`PUT /invoices/{id}/status` → 200) | API-22, NFR-06 | Possible defect | V52 |
| D41 | Any customer can download another customer's invoice PDF by its number (200, `application/pdf`); the PDF status call has no owner check either | API-14, NFR-06 | Possible defect | V51 |
| D42 | Another customer's favourite can be read by ID (200); `DELETE` answers 204 although nothing is deleted | API-16, NFR-06 | Possible defect | V53 |
| D43 | Any customer can change the status of, and reply to, another customer's message (200, 201) | API-17, API-22, NFR-06 | Possible defect | V54 |
| D44 | Brands and categories can be created and renamed with no token (201, 200); product writes with no token answer 422 or 404, not 401 | API-22 | Possible defect | V62 |
| D45 | A guest contact message without `email` → 200 (the spec requires it when not signed in) | API-17 | Possible defect | V56 |
| D46 | Contact form with 251 characters: Send does nothing, no message, no request | FR-CON-03, NFR-14 | Possible defect | V56 |
| D47 | `http://practicesoftwaretesting.com` answers 200 over plain HTTP; the API redirects (301); no HSTS header on the API | NFR-03 | Possible defect | V64 |
| D48 | An order's status changes by itself to AWAITING_SHIPMENT and its PDF becomes ready within about 6 minutes | FR-ACC-09, FR-ADM-02, FR-ADM-05 | SRS gap | V47 |
| D49 | Registration through the form ends on `/auth/login` with no confirmation message | FR-AUTH-01 | SRS gap | V01 |
| D50 | After 320 idle seconds "Confirm" fails with 401 and the page shows no error | FR-AUTH-17, NFR-14 | Possible defect | V14 |
| D51 | Other users of the shared demo change the data: a 51st product appeared within 2 hours | Section 2.2 | SRS gap (environment) | V70 |
| D52 | "Sign out" in the user menu sends no `GET /users/logout`: the previous token still answers 200 on `GET /users/me` (for at most 300 seconds) | FR-AUTH-12 | Possible defect | Task B6, TC-AUTH-062 |
| D53 | axe-core (WCAG 2.1 A and AA) reports on Home the rules `label-content-name-mismatch` and `list` (serious) and on Login `button-name` (critical) and `label-content-name-mismatch` (serious) | NFR-08 | Possible defect | Task B6, TC-CAT-049, TC-AUTH-070 |

Totals: 53 differences: 36 possible defect, 14 srs gap, 2 explained, 1 documentation. (D20 and D44 describe the same defect from the spec side and the live side.)

### 7.2 Between the spec and the live API

The live value is used in the requirements above.

| Operation | Spec | Live | Requirement |
| ----- | ----- | ----- | ----- |
| `POST /users/login` | Example `expires_in` 120, `token_type` "Bearer" | `expires_in` 300, `token_type` "bearer" | API-01 |
| `POST /favorites` | 200 | 201 | API-16 |
| `POST /invoices` | 200 | 201 | API-13 |
| `POST /invoices/guest` | 200 | 201 | API-21 |
| `POST /payment/check` | Only 200 listed | 422 for invalid details | API-19 |
| `PUT /carts/{cartId}/product/quantity` | Body key `success` | Body `{"result":"item added or updated"}` | API-11 |
| `GET /products` | No `eco_friendly` parameter, no `co2_rating` sort | The UI sends both and the list changes | FR-CAT-11, FR-CAT-15 |
| `GET /users/{userId}` for another user | 401, 404, 405 listed | 404 `{"error":"You are not authorized to view this user."}` | API-15 |
| `POST /users/register` | `email` has `format: email`; `dob` "between 18 and 75 years ago" | Any string is accepted as email; ages from 18 years and 1 day to 90 years are accepted; `dob` may be left out | FR-AUTH-05, FR-AUTH-07 |
| `PUT /users/{userId}` | `password` is required | Works without `password` | API-15 |
| `PUT /users/{userId}` with a duplicate email | 409 | 403 with a database error text | FR-ACC-03 |
| `POST /users/change-password` with a wrong current password | Not listed | 400 `{"success":false,"message":"…"}` | FR-ACC-04 |
| `GET /users/refresh` with no token | 200, 400, 401 listed | 500 | API-06 |
| `GET /invoices/{invoice_number}/download-pdf-status` | 200, 401, 404 | 400 `{"status":"NOT_INITIATED"}` until the PDF job starts, also for a number that does not exist | FR-ACC-09 |
| `POST /brands`, `POST /categories`, `PUT` on both | No security listed | No token needed | API-22 |
| `POST /messages` as a guest | `email` required when not signed in | Accepted without `email` | API-17 |
| `POST /carts/{id}` for an unknown cart | 404 | 404 `{"message":"Cart not found"}` (other 404 answers: "Requested item not found") | API-12 |
