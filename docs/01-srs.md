# Toolshop — Software Requirements Specification v1.1

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First draft written by the AI, one area per prompt, from the feature inventory and the OpenAPI spec | Task A2, `docs/prompts/02-srs-area.md` |
| 1.1 | 2026-12-26 | Review round SRS-R1 applied: 29 findings, 18 accepted, 10 changed, 1 rejected. New: FR-AUTH-16..18, FR-CAT-15, FR-CAT-16, FR-CON-06, FR-ADM-09, FR-ADM-10, API-21, API-22, NFR-15, priority rule (3.0), section 7 (differences). Rewritten: FR-AUTH-03, FR-AUTH-13, FR-CAT-03, FR-CART-05, FR-ACC-07, API-03, API-12..20, NFR-01, NFR-04, NFR-06, NFR-07. Priority lowered to P2: FR-CAT-07, FR-ACC-02, FR-ACC-03. Open questions Q27 to Q47 added | Task A3, `docs/00-ai-review-log.md` (SRS-R1) |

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
| `[verify]` | The AI was not sure; a human must check this in the live app (task A7) |
| `<TBD-A7>` | An exact text or value that is not known yet and is filled in by task A7 |

### 1.4 References

| Ref | Document |
| ----- | ----- |
| R1 | `docs/evidence/feature-inventory.md` — what was seen in the live app on 2026-12-26 |
| R2 | `docs/evidence/openapi.json` — Toolshop API 5.0.0, OpenAPI 3.2.0, 88 operations |
| R3 | `docs/evidence/api-probe-run1.txt`, `api-probe-run2.txt` — raw API answers |
| R4 | `docs/evidence/ui-dump-*.txt` and `docs/evidence/screens/` — raw UI observations |
| R5 | `docs/04-interfaces.md` — interface IDs (IF-xx); interfaces are specified there, not here |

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
- The environment is a shared public demo. Its database is reset on a schedule `[verify]` and other people use it at the same time.

### 2.3 Constraints

- No access to the source code, the database or the server logs: black-box testing only.
- Tests may create data only through the public UI and API, and must remove what they create where an endpoint allows it.
- The shared demo accounts must not be changed or locked.
- **Forgot password must never be submitted for a real account.** The spec says the endpoint "actually sets the password to `welcome02`". It may be submitted only for an unknown email or for a throwaway account.
- No email inbox is available, so nothing that depends on reading an email can be checked.
- Performance checks must stay small: the environment is shared, so no load test is run against it.

### 2.4 Assumptions

Every assumption is listed in section 6 with a `[verify]` tag and is checked in task A7.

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
| FR-AUTH-01 | A guest can register a customer account | P1 | Given all 12 fields are valid, when Register is clicked, then `POST /users/register` returns 201 and the browser shows `<TBD-A7>` `[verify]`; the new email and password can log in | Screen: Register; API: POST /users/register |
| FR-AUTH-02 | The registration form rejects empty required fields | P1 | When Register is clicked with all fields empty, then each of these messages is shown and no request is sent: "First name is required", "Last name is required", "Date of Birth is required", "Country is required", "Postcode is required", "House number is required", "Street is required", "City is required", "State is required", "Phone is required.", "Email is required", "Password is required". (The API itself requires only 4 fields, see API-03 and D19) | Screen: Register |
| FR-AUTH-03 | Registration enforces the password policy | P1 | A password is accepted only if it has at least 8 characters, 1 uppercase letter, 1 lowercase letter, 1 digit and 1 symbol. API: 7 characters → 422 "The password field must be at least 8 characters."; no symbol → 422 "The password field must contain at least one symbol."; no uppercase → 422 "The password field must contain at least one uppercase and one lowercase letter."; no lowercase → the same message `[verify]`; no digit → 422 "The password field must contain at least one number." `[verify]`. UI: the form states the same 8-character rule in its error message `[verify]` (seen: "Password must be minimal 6 characters long.", difference D1) | API: POST /users/register; Screen: Register |
| FR-AUTH-04 | Registration rejects a password known from a data leak | P2 | Password `Welcome01!` → 422 "The given password has appeared in a data leak. Please choose a different password." | API: POST /users/register |
| FR-AUTH-05 | Registration enforces the age limits | P2 | Date of birth less than 18 years before today → 422 "Customer must be 18 years old."; exactly 18 years → accepted `[verify]`; more than 75 years before today → rejected `[verify]`; a body with no `dob` is rejected `[verify]` | API: POST /users/register; spec: "between 18 and 75 years ago" |
| FR-AUTH-06 | Registration rejects an email that is already registered | P1 | Registering an existing email → 409 "A customer with this email address already exists."; no second account is created | API: POST /users/register |
| FR-AUTH-07 | Registration rejects a malformed email | P2 | An email without "@" → 422 with the message `<TBD-A7>` `[verify]` (seen: the API accepted `not-an-email` with 201, difference D2) | Assumption `[verify]`; spec: `format: email` |
| FR-AUTH-08 | A customer can log in with email and password | P1 | Given a registered customer, when valid credentials are submitted, then the URL is `/account`, the heading is "My account" and the user menu shows the customer's first and last name | Screen: Login; API: POST /users/login |
| FR-AUTH-09 | Login rejects wrong credentials | P1 | Unknown email or wrong password → the message "Invalid email or password" is shown, the URL stays `/auth/login` and no user menu appears | Screen: Login |
| FR-AUTH-10 | The login form validates its fields before sending | P2 | Both empty → "Email is required" and "Password is required". Email `not-an-email` → "Email format is invalid". Password of 1 character → "Password length is invalid" | Screen: Login |
| FR-AUTH-11 | An account is locked after repeated failed logins | P2 | After `<TBD-A7>` failed logins in a row for one account `[verify]`, a login with the correct password returns 423 `[verify]`; a successful login before that limit sets `failed_login_attempts` back to 0 `[verify]` | API: POST /users/login (423 in spec; `failed_login_attempts` seen at 1); Assumption `[verify]` |
| FR-AUTH-12 | A signed-in user can sign out | P1 | When "Sign out" is chosen, then the header shows "Sign in", `/account` redirects to `/auth/login`, and the previous token gets 401 on `GET /users/me` | Screen: user menu; API: GET /users/logout |
| FR-AUTH-13 | A guest can ask for a password reset | P3 | Empty email → "Email is required" and no request is sent. For any email that is not empty, the answer must be the same whether or not the email is registered (NFR-07) `[verify]`. Seen for an unknown email: "The selected email is invalid." (difference D5). Only an unknown email or a throwaway account may be used (section 2.3, difference D15) | Screen: Forgot password; API: POST /users/forgot-password |
| FR-AUTH-14 | Pages that need a session redirect guests to login | P1 | A guest opening `/account` or `/admin/dashboard` ends on `/auth/login`; the same holds for `/account/profile` and `/account/invoices` `[verify]` | Screen: Login (redirect seen for `/account` and `/admin/dashboard`) |
| FR-AUTH-15 | An admin who logs in lands on the admin dashboard | P2 | Given the admin account, when valid credentials are submitted, then the URL is `/admin/dashboard` and the user menu lists Dashboard, Brands, Categories, Products, Orders, Users, Messages, Settings | Screen: Login, Admin dashboard |
| FR-AUTH-16 | A disabled account cannot log in | P2 | For a user whose "Enabled" flag is off, `POST /users/login` with the correct password → 403 `[verify]` and no token | API: POST /users/login (403 "Account disabled" in spec); Screen: Admin user form ("Enabled"); Assumption `[verify]` |
| FR-AUTH-17 | An expired session does not lose the customer's work | P2 | When the token is older than 300 seconds, the next protected action either succeeds after a silent refresh or sends the customer to `/auth/login`; in both cases the cart content is kept and no order is half-created `[verify]` (seen once: `GET /users/refresh` → 500 and `POST /invoices` → 422, difference D12) | Assumption `[verify]`; API: GET /users/refresh |
| FR-AUTH-18 | An admin cannot open the customer account pages | P3 | A signed-in admin opening `/account` ends on `/auth/login` (seen); whether this is intended is open `[verify]` | Screen: My account (redirect seen) |

### 3.2 Product catalog (CAT)

The home page always applies two hidden limits: price from 1 to 100 and no rental items. With the seeded data this gives 5 pages, while the unfiltered API list has 50 products on 6 pages. "All pages" below means all pages of the list the UI shows.

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-CAT-01 | The home page lists products as cards | P1 | The first page shows 9 cards; each has an image, a name, a price in the format `$<number with 2 decimals>` and a CO₂ badge; no card is a rental item and no price is outside 1 to 100 | Screen: Home; API: QUERY /products |
| FR-CAT-02 | The list is paged | P1 | Clicking » on page 1 loads page 2 with a different first product; « is disabled on page 1 `[verify]`; » is disabled on the last page `[verify]` | Screen: Home |
| FR-CAT-03 | A user can search products by name | P1 | Searching "hammer" shows the caption "Searched for: hammer" and a count line "<n> products found for 'hammer'" where n equals the number of cards over all pages; every card's name contains "hammer" in any letter case. Whether every product whose name contains the term must be returned is open `[verify]` (seen: 6 results, "Sledgehammer" not among them, difference D18) | Screen: Home; API: QUERY /products/search |
| FR-CAT-04 | A search with no match says so | P2 | Searching "zzzznotfound" shows "There are no products found." and 0 cards | Screen: Home |
| FR-CAT-05 | A search can be reset | P2 | After a search, clicking X clears the search box and the first page of the default list (9 cards) returns | Screen: Home |
| FR-CAT-06 | A user can sort by name | P2 | "Name (A - Z)" orders the names on the page ascending, "Name (Z - A)" descending; across all pages and with mixed letter case `[verify]` | Screen: Home (first 4 names seen) |
| FR-CAT-07 | A user can sort by price | P2 | "Price (Low - High)" orders prices ascending; "Price (High - Low)" descending; equal prices may appear in any order | Screen: Home |
| FR-CAT-08 | A user can filter by category | P1 | Ticking "Hammer" shows only products whose category is Hammer; ticking a parent category shows products of all its sub-categories `[verify]`; unticking restores the list | Screen: Home; API: `by_category` |
| FR-CAT-09 | A user can filter by brand, combined with category | P2 | Ticking a brand shows only that brand's products; with "Hammer" also ticked, only products that match both are shown | Screen: Home; API: `by_brand` |
| FR-CAT-10 | A user can limit the list to a price range | P2 | With the range set to min–max, every product shown has min ≤ price ≤ max; both limits are inclusive `[verify]`; the default range is 1 to 100 and the scale is 0 to 200 | Screen: Home; API: `between=price,min,max` |
| FR-CAT-11 | A user can show only eco-friendly products | P3 | Ticking "Show only eco-friendly products" shows only cards with the "ECO" badge | Screen: Home; API: `eco_friendly` |
| FR-CAT-12 | A user can open a category page from the menu | P2 | Categories → Hand Tools opens `/category/hand-tools` with the heading "Category: Hand Tools" and only products of the Hand Tools sub-categories | Screen: Category |
| FR-CAT-13 | A user can see rental items | P3 | Categories → Rentals opens `/rentals` with the heading "Rentals" and only products with `is_rental = true` | Screen: Rentals |
| FR-CAT-14 | Out-of-stock products are marked in the list | P2 | A product with `in_stock = false` shows the label "Out of stock" on its card | Screen: Home; API: `in_stock` |
| FR-CAT-15 | A user can sort by CO₂ rating | P3 | "CO₂ Rating (A - E)" orders the badges from A to E, "CO₂ Rating (E - A)" from E to A | Screen: Home; API: `sort=co2_rating,asc` (not in the spec) |
| FR-CAT-16 | A user can compare products | P3 | Clicking Compare on 2 cards shows a bar "2 product(s) selected" with "Clear All" and "Compare Now"; "Compare Now" opens `/comparison` showing both products `[verify]`; "Clear All" removes the bar `[verify]` | Screen: Home (bar seen) |

### 3.3 Product details (PROD)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-PROD-01 | The details page shows the product data | P1 | The page shows the same name and price as `GET /products/{id}` returns, plus the description, the CO₂ badge and a "Specifications" table | Screen: Product details; API: GET /products/{productId} |
| FR-PROD-02 | A user can choose a quantity from 1 to 99 | P2 | The quantity starts at 1; "Increase quantity" adds 1; "Decrease quantity" subtracts 1; the value does not go below 1 `[verify]` or above 99 `[verify]`, also when typed | Screen: Product details (`min=1`, `max=99`) |
| FR-PROD-03 | The page shows related products | P3 | A "Related products" section lists the products returned by `GET /products/{id}/related`; clicking one opens its details page | Screen: Product details |
| FR-PROD-04 | An out-of-stock product cannot be added to the cart from the UI | P1 | For a product with `in_stock = false`, the label "Out of stock" is shown and the "Add to cart" button, the quantity field and both quantity buttons are disabled. (API behaviour: API-12) | Screen: Product details |
| FR-PROD-05 | A customer can add a product to favourites | P2 | Signed in, clicking "Add to favourites" shows "Product added to your favorites list." and the product appears under `/account/favorites` | Screen: Product details |
| FR-PROD-06 | A guest cannot add favourites | P2 | Not signed in, clicking "Add to favourites" shows "Unauthorized, can not add product to your favorite list." and `POST /favorites` returns 401 | Screen: Product details |
| FR-PROD-07 | An unknown product ID does not show a broken page | P3 | Opening `/product/<unknown id>` shows `<TBD-A7>` `[verify]`; the API returns 404 "Requested item not found" | API: GET /products/{productId}; Assumption `[verify]` for the UI |

### 3.4 Cart (CART)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-CART-01 | A user can add a product to the cart | P1 | Clicking "Add to cart" shows "Product added to shopping cart." and the cart badge appears; the badge shows the sum of the quantities of all lines `[verify]` | Screen: Product details |
| FR-CART-02 | Adding the same product again increases its quantity | P2 | Adding quantity 1 and then quantity 2 of one product gives one cart line with quantity 3 | API: POST /carts/{id} |
| FR-CART-03 | The cart shows each line and the totals | P1 | Each line shows the product name, quantity, unit price and line total = quantity × unit price; with no discount, the cart total = the sum of the line totals; all amounts have 2 decimals (2 × $14.15 → "$28.30"). Discount rules are open (Q41) | Screen: Cart |
| FR-CART-04 | A user can change a quantity in the cart | P1 | Changing a quantity and leaving the field shows "Product quantity updated." and updates the line total and the cart total | Screen: Cart |
| FR-CART-05 | The cart quantity field accepts only 1 to 99 | P2 | Typing 0, −1 or 100 in the quantity field and leaving it does not change the stored quantity, and the field shows `<TBD-A7>` `[verify]`. (API limits: API-12) | Screen: Cart (`min=1`, `max=99`); Assumption `[verify]` for the reaction |
| FR-CART-06 | A user can remove a line from the cart | P1 | Clicking the remove button shows "Product deleted." and the line disappears; the total is recalculated | Screen: Cart |
| FR-CART-07 | The cart survives a page reload and a login | P2 | After adding a product, reloading the page keeps the cart content; logging in afterwards keeps it too. (Both seen in `storage-check-output.txt`; a new browser tab has an empty cart because the cart ID is kept per tab) | Screen: header cart badge |
| FR-CART-08 | An empty cart says it is empty | P3 | With no items, the cart page shows the text `<TBD-A7>` `[verify]` (seen: only the step indicator, difference D8) | Assumption `[verify]` |

### 3.5 Checkout (CHK)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-CHK-01 | A guest must sign in before paying | P1 | At step 2 a guest sees the login form; after a valid login the same cart is still there and the flow continues at step 2 with "Proceed to checkout" `[verify]` | Screen: Checkout step 2 |
| FR-CHK-02 | A signed-in customer passes step 2 without logging in again | P1 | Step 2 shows "Hello <first name> <last name>, you are already logged in. You can proceed to checkout." and an enabled "Proceed to checkout" button | Screen: Checkout step 2 |
| FR-CHK-03 | The billing address is required | P1 | "Proceed to checkout" at step 3 is disabled while State is empty and enabled when all 6 fields are filled; the same holds for Country, Postal code, House number, Street and City `[verify]`. (The API stores 5 fields: the house number is not part of `POST /invoices`) | Screen: Checkout step 3 |
| FR-CHK-04 | The billing address is pre-filled from the profile | P2 | At step 3 the fields show the street, city, state, country and postal code stored in the customer's profile `[verify]` (seen: the postcode lookup replaced street, city and state, difference D7) | Assumption `[verify]` |
| FR-CHK-05 | The customer can choose one of 5 payment methods | P1 | The list offers exactly: Bank Transfer, Cash on Delivery, Credit Card, Buy Now Pay Later, Gift Card; "Check payment" is disabled until one is chosen | Screen: Checkout step 4 |
| FR-CHK-06 | Each payment method asks for its own details | P2 | Bank Transfer: Bank Name, Account Name, Account Number. Credit Card: Credit Card Number, Expiration Date, CVV, Card Holder Name. Buy Now Pay Later: Monthly Installments (3, 6, 9, 12). Gift Card: Gift Card Number (max 16 characters), Validation Code (max 4 characters). Cash on Delivery: none. "Check payment" stays disabled until the shown fields are filled (seen for Bank Transfer, Buy Now Pay Later and Gift Card; `[verify]` for Credit Card) | Screen: Checkout step 4 |
| FR-CHK-07 | Credit card details are validated | P2 | A card number in a wrong format, an expiry date that is not after today, or a CVV in a wrong format → 422 with one message per field and no order. The accepted formats are `<TBD-A7>` `[verify]` | API: POST /payment/check (422 seen) |
| FR-CHK-08 | A valid payment is confirmed | P1 | With Cash on Delivery, clicking "Check payment" shows "Payment was successful" and the button text becomes "Confirm" | Screen: Checkout step 4 |
| FR-CHK-09 | Confirming places the order | P1 | Clicking "Confirm" shows "Thanks for your order! Your invoice number is INV-<4-digit year><6 digits>." and `POST /invoices` returns 201; clicking twice does not create two orders `[verify]` | Screen: Checkout step 4; API: POST /invoices |
| FR-CHK-10 | A placed order appears in the customer's invoices with the cart total | P1 | The new invoice number is listed under `/account/invoices`; its total equals the cart total shown at step 1 | Screen: Invoices |
| FR-CHK-11 | The cart is empty after an order | P2 | After the confirmation message, the cart badge is gone and `/checkout` shows no lines `[verify]` | Assumption `[verify]` |

### 3.6 My account (ACC)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-ACC-01 | A customer sees an account overview | P2 | `/account` shows the heading "My account" and links to Favorites, Profile, Invoices and Messages; each link opens its page | Screen: My account |
| FR-ACC-02 | A customer can view their profile | P2 | `/account/profile` shows the first name, last name, email, phone, street, postal code, city, state and country that `GET /users/me` returns | Screen: Profile; API: GET /users/me |
| FR-ACC-03 | A customer can update their profile | P2 | Changing a field and clicking "Update Profile" shows "Your profile is successfully updated!"; after a reload the new value is shown. An empty first name → rejected with `<TBD-A7>` `[verify]`; a first name of 41 characters → rejected `[verify]`; changing the email to one that is already registered → rejected (409 in the spec) `[verify]` | Screen: Profile; API: PUT /users/{userId} |
| FR-ACC-04 | Changing the password needs the current password | P1 | With a wrong current password, "Change Password" shows "Your current password does not matches with the password." and the old password still logs in. With all three fields empty, a required-field message is shown `[verify]` (seen: the same "current password" message, difference D14) | Screen: Profile; API: POST /users/change-password |
| FR-ACC-05 | A customer can change their password | P2 | With the right current password and a new password that meets FR-AUTH-03 entered twice, the change succeeds; the old password no longer logs in and the new one does `[verify]`; a confirmation that differs, or a new password that breaks FR-AUTH-03, is rejected `[verify]` | Screen: Profile; Assumption `[verify]` for the results |
| FR-ACC-06 | A customer can see and remove favourites | P2 | `/account/favorites` lists each favourite with name and description; clicking delete removes it from the list and `DELETE /favorites/{id}` returns 204 | Screen: Favorites |
| FR-ACC-07 | A customer sees a list of their invoices | P1 | `/account/invoices` lists one row per invoice of the customer with Invoice Number, Billing Address, Invoice Date and Total, and a "Details" link. (Ownership is specified in API-14) | Screen: Invoices; API: GET /invoices |
| FR-ACC-08 | A customer can open an invoice | P2 | "Details" shows the invoice number, date, total, billing address, payment method and one line per product with quantity, price and line total | Screen: Invoice details |
| FR-ACC-09 | A customer can download an invoice as PDF | P3 | "Download PDF" becomes enabled when `<TBD-A7>` `[verify]` and then downloads a PDF file (seen: disabled, status call returned 400) | Screen: Invoice details; API: GET /invoices/{invoice_number}/download-pdf |
| FR-ACC-10 | A customer can see the messages they sent | P3 | `/account/messages` lists the customer's contact messages with the columns `<TBD-A7>` `[verify]` | Screen: Messages; Assumption `[verify]` for the columns |

### 3.7 Contact (CON)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-CON-01 | A guest can send a contact message | P2 | With first name, last name, a valid email, a subject and a message of 50 to 250 characters, clicking Send shows the text `<TBD-A7>` `[verify]` and `POST /messages` returns 200 | Screen: Contact; API: POST /messages |
| FR-CON-02 | The contact form rejects empty required fields | P2 | Clicking Send on an empty form shows "First name is required", "Last name is required", "Email is required", "Subject is required", "Message is required" | Screen: Contact |
| FR-CON-03 | The contact form limits the message length | P2 | 49 characters → "Message must be minimal 50 characters" `[verify: only 9 characters was tried]`; 50 characters → accepted `[verify]`; 250 characters → accepted `[verify]`; 251 characters → rejected `[verify]`. (API limits: API-17) | Screen: Contact; spec: `maxLength: 250` |
| FR-CON-04 | A signed-in customer does not re-enter name and email | P3 | Signed in, the form shows only Subject, Message and Attachment; the stored message carries the customer's user ID `[verify]` | Screen: Contact |
| FR-CON-05 | A sent message reaches the admin | P2 | A sent message appears in `/admin/messages` with the sender's name, the subject and the status "NEW" | Screen: Admin messages |
| FR-CON-06 | A message can carry an attachment | P3 | The form has a file field "Attachment"; the accepted file types and sizes are `<TBD-A7>` `[verify]`; a file outside them is rejected with a message `[verify]` | Screen: Contact; API: POST /messages/{messageId}/attach-file |

### 3.8 Administration (ADM)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-ADM-01 | Only an admin can open the admin pages | P1 | A guest opening `/admin/dashboard` ends on `/auth/login`; a customer opening `/admin/dashboard` ends on `/auth/login`; an admin sees the page. The same holds for `/admin/users` and `/admin/orders` `[verify]` | Screen: Admin (redirects seen for the dashboard) |
| FR-ADM-02 | The dashboard shows the latest orders | P2 | `/admin/dashboard` shows a table with Invoice Number, Billing Address, Invoice Date, Status and Total for orders with status AWAITING_FULFILLMENT | Screen: Admin dashboard |
| FR-ADM-03 | An admin can manage brands | P2 | The list shows Id, Name, Slug. "Add Brand" with empty fields shows "Name is required" and "Slug is required". A new brand with a unique slug appears in the list `[verify]`; a slug that already exists is rejected (409 in the spec) `[verify]`; a brand can be renamed `[verify]`; a brand without products can be deleted `[verify]`; a brand that still has products cannot (409 in the spec) `[verify]` | Screen: Admin brands |
| FR-ADM-04 | An admin can manage products | P2 | The list shows Id, Name, Stock, Price with 9 rows per page and a search. A product can be added with name, description, stock, price, brand, category and image `[verify]` | Screen: Admin products |
| FR-ADM-05 | An admin can change an order's status | P2 | The order details offer AWAITING_FULFILLMENT, ON_HOLD, AWAITING_SHIPMENT, SHIPPED, COMPLETED; choosing one and clicking "Update status" stores it and the list shows the new status `[verify]`. (Cosmetic: the date field is labelled "Invoice Number", difference D13) | Screen: Admin order details |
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
| API-06 | A token can be refreshed and expires | P2 | `GET /users/refresh` → 200 with a new `access_token`; the old token then gets 401. A token older than 300 seconds gets 401 `[verify]` | API: GET /users/refresh |
| API-07 | Logout invalidates the token | P1 | `GET /users/logout` → 200 `{"message":"Successfully logged out"}`; the same token then gets 401 on `GET /users/me` | API: GET /users/logout |
| API-08 | The product list is paged | P1 | `GET /products` → 200 with `current_page`, `data`, `from`, `to`, `per_page` = 9, `total`, `last_page` = ceil(total / 9); `?page=2` returns the next 9; a page beyond `last_page` → 200 with an empty `data`. (The UI sends `"page":"0"` for the first page and gets `current_page` 1, difference D11) | API: GET /products |
| API-09 | The product list can be filtered and sorted | P2 | `by_category`, `by_brand`, `between=price,<min>,<max>`, `is_rental`, `sort=<name or price>,<asc or desc>` each restrict or order `data` as named. `GET /products/search?q=<text>`: every returned name contains the text in any letter case; an empty `q` → 200 with 0 products. The same filters work with the `QUERY` method and a JSON body | API: GET and QUERY /products, /products/search |
| API-10 | A product can be read by ID | P1 | `GET /products/{id}` → 200 with `id`, `name`, `description`, `price` (number), `in_stock` (boolean), `brand`, `category`, `product_image`; unknown ID → 404 `{"message":"Requested item not found"}` | API: GET /products/{productId} |
| API-11 | A cart can be created, filled, changed and deleted | P1 | `POST /carts` → 201 with `id`. `POST /carts/{id}` with `product_id` and `quantity` → 200 `{"result":"item added or updated"}`. `GET /carts/{id}` → 200 with `cart_items[]` holding `quantity`, `product_id`, `product`. `PUT /carts/{id}/product/quantity` → 200. `DELETE /carts/{id}/product/{productId}` → 204. `DELETE /carts/{id}` → 204, then `GET` → 404. No token is needed (see Q36) | API: /carts |
| API-12 | The cart validates its input | P2 | Quantity 0 or −1 → 422 "The quantity field must be at least 1."; quantity 1 and 99 → 200; quantity 100 → `<TBD-A7>` `[verify]`; quantity 1.5 or text → 422 `[verify]`; missing quantity → 422 "The quantity field is required."; unknown product → 422 "The selected product id is invalid."; unknown cart → 404; a product with `in_stock = false` → rejected `[verify]` | API: /carts |
| API-13 | An order can be placed from a cart | P1 | `POST /invoices` with a token, a `cart_id` holding at least 1 item, `billing_street`, `billing_city`, `billing_state`, `billing_country`, `billing_postal_code`, a `payment_method` and `payment_details` → 201 with `id`, `invoice_number` matching `INV-\d{10}`, `user_id` = the caller, and `total` = `subtotal` minus discounts (with no discount: the sum of quantity × price) `[verify: seen once in the browser, response not saved]`. Without a token → 401 `[verify]`. A missing billing field, a `payment_method` outside the 5 values, an unknown `cart_id` or an empty cart → 4xx and no invoice `[verify]`. The same cart sent twice does not create a second invoice `[verify]` | API: POST /invoices |
| API-14 | A customer can read only their own invoices | P1 | `GET /invoices` with a customer token lists only invoices whose `user_id` is the caller. `GET /invoices/{id}` and `GET /invoices/{invoice_number}/download-pdf` for another customer's invoice → status 403 or 404 `[verify]` and a body with no field of that invoice. In the same test the owner reads the invoice with 200 (positive control) | API: GET /invoices, GET /invoices/{invoiceId} |
| API-15 | A customer can read and change only their own user record | P1 | `GET /users/{own id}` → 200. `GET /users/{other id}` → 404 `{"error":"You are not authorized to view this user."}` (seen; 403 would also be acceptable, difference D6). `PUT`, `PATCH` and `DELETE /users/{other id}` → status 403 or 404 `[verify]` and the other record is unchanged | API: /users/{userId} |
| API-16 | Favourites are per customer and unique | P2 | `POST /favorites` → 201 with `id`, `product_id`, `user_id`; the same product again → 409 `{"message":"Duplicate Entry"}`; `GET /favorites` lists only the caller's; `DELETE /favorites/{id}` → 204. `GET` or `DELETE /favorites/{id}` for another customer's favourite → status 403 or 404 `[verify]` and the favourite still exists | API: /favorites |
| API-17 | A contact message is validated and stored | P2 | `POST /messages` with `subject` and `message` (and `name`, `email` when not signed in) → 200 with `id` and `status` = "NEW"; missing subject or message → 422 "The subject field is required." / "The message field is required."; a message of 251 characters → 422 `[verify]`; a message of 49 characters → 422 `[verify]` (seen: 200, difference D3). `GET /messages/{id}` for another customer's message → status 403 or 404 `[verify]` | API: /messages |
| API-18 | Error answers have a fixed status and body per error class | P2 | Unknown ID → 404 `{"message":"Requested item not found"}`; unsupported method → 405 `{"message":"Method is not allowed for the requested route"}`; no or bad token → 401 `{"message":"Unauthorized"}`; wrong role → 403 `{"message":"Forbidden"}`; every error body is valid JSON. (Login errors use the key `error` and two 422 shapes exist, difference D17) | API: all |
| API-19 | The payment check validates the payment details | P2 | Valid details → 200 `{"message":"Payment was successful"}`; credit card with a bad number, a past expiry or a bad CVV → 422 with one message per field; an empty body → 422 `[verify]` (seen: 200, difference D4); a method outside the 5 values → 422 `[verify]` | API: POST /payment/check |
| API-20 | Only an admin can delete catalog and user records | P2 | `DELETE /brands/{id}`, `/categories/{id}`, `/products/{id}`, `/users/{id}` without a token → 401 `[verify]`; with a customer token → 403 `[verify]`; with an admin token → 204 (seen for users; `[verify]` for the others); deleting a brand or category that is still used → 409 `[verify]` | API: DELETE endpoints (security `apiAuth`; 409 "Returns when the entity is used elsewhere") |
| API-21 | Guest checkout through the API is either supported or refused, not half-done | P3 | `POST /invoices/guest` (no token; body as API-13 plus `guest_email`, `guest_first_name`, `guest_last_name`) → `<TBD-A7>` `[verify]`. If it creates an invoice, the invoice has no `user_id` of another customer and is not listed for any customer | API: POST /invoices/guest; Assumption `[verify]` |
| API-22 | Only an admin can create or change catalog records and order status | P1 | `POST`, `PUT` and `PATCH` on `/brands`, `/categories` and `/products`, and `PUT /invoices/{id}/status`, `PUT /messages/{id}/status`: without a token → 401 `[verify]`; with a customer token → 403 `[verify]`; with an admin token → 2xx. (The spec lists no token for the brand, category and product writes, difference D20) | Assumption `[verify]`; API: write endpoints |

## 5. Non-functional requirements

| ID | Category | Requirement | Measure |
| ----- | ----- | ----- | ----- |
| NFR-01 | Performance (API) | Catalog reads answer within a time limit | 95th percentile of `GET /products` response time ≤ 2 000 ms over 30 requests sent one after another (no parallel load, section 2.3) `[verify: the target is an assumption]` |
| NFR-02 | Performance (UI) | The home page becomes usable within a time limit | On Chromium desktop, the first product card is visible ≤ 5 seconds after navigation starts, in 9 of 10 runs `[verify: the target is an assumption]` |
| NFR-03 | Security (transport) | All traffic is encrypted | Every request made by the UI uses `https://`; `http://practicesoftwaretesting.com` redirects to HTTPS (status 301 or 308) `[verify]` |
| NFR-04 | Security (secrets) | Passwords are never returned or shown | The answers of `POST /users/register`, `POST /users/login`, `GET /users/me` and `GET /users/{id}` contain no `password` field; the password inputs on Login, Register and Profile have `type="password"` until the show button is clicked. (The admin Add User form shows the password as plain text, difference D16, FR-ADM-10) |
| NFR-05 | Security (session) | Sessions are short-lived | `expires_in` = 300 seconds; a request with a token older than 300 seconds returns 401 `[verify]` |
| NFR-06 | Security (access control) | A user can reach only their own data | 0 of the cross-user requests in API-14 (invoices, invoice PDF), API-15 (user record), API-16 (favourites) and API-17 (messages) return or change another user's data. Carts are not covered: they have no owner (Q36) |
| NFR-07 | Security (privacy) | The app does not reveal which emails are registered | Login returns the same message for an unknown email and for a wrong password (seen: "Invalid email or password"). Forgot password returns the same status and body for a registered and an unknown email `[verify]` (seen for unknown: 422 "The selected email is invalid.", difference D5) |
| NFR-08 | Accessibility | Key pages have no serious accessibility problems | 0 axe-core violations of impact "critical" or "serious" for WCAG 2.1 A and AA on Home, Login, Register, Product details and Cart |
| NFR-09 | Accessibility (forms) | Every form field has a label | 100% of visible inputs on Login, Register, Contact and Checkout have an accessible name (axe rule `label` passes) |
| NFR-10 | Compatibility | The main journey works in three browser engines | All P1 UI tests pass on current Chromium, Firefox and WebKit at 1366 × 900 |
| NFR-11 | Localisation | The UI is offered in 7 languages | The language menu lists DE, EL, EN, ES, FR, NL, TR; choosing DE shows "Kontakt" and "Einloggen" in the header without a reload |
| NFR-12 | Reliability | The main journey causes no server errors | 0 responses with status ≥ 500 during the P1 end-to-end journey (browse → cart → checkout → invoice) when it is completed within 300 seconds. (A 500 on `GET /users/refresh` was seen in a longer session, difference D12, FR-AUTH-17) |
| NFR-13 | Data integrity | Money is shown and calculated to the cent | Every price and total has exactly 2 decimals; with no discount, cart total and invoice total equal the sum of quantity × unit price with a difference of 0.00 |
| NFR-14 | Usability (feedback) | Every user action that changes data gives feedback | Add to cart, update quantity, remove line, update profile and place order each show their message from section 3 within 3 seconds `[verify: the target is an assumption]` |
| NFR-15 | Usability (navigation) | An unknown address tells the user so | Opening a URL that matches no route shows a "not found" page with the text `<TBD-A7>` `[verify]` (seen: silent redirect to the home page and a console error, difference D9) |

## 6. Open questions

Every item is an assumption or an unexplained observation. Each is checked in the live app in task A7.

| # | Question | Requirement | Why it is open |
| - | ----- | ----- | ----- |
| Q1 | Where does the UI go after a successful registration? | FR-AUTH-01 | Registration was done through the API, not the form |
| Q2 | Is a date of birth exactly 18 years ago accepted, and is there an upper limit of 75 years? | FR-AUTH-05 | Only age 17 was tried; the upper limit is only in the spec text |
| Q3 | Should a malformed email be rejected at registration? | FR-AUTH-07 | The spec says `format: email`; the API accepted `not-an-email` (D2) |
| Q4 | After how many failed logins is an account locked, what is the answer, and when does the counter reset? | FR-AUTH-11 | The spec lists 423 but gives no count |
| Q5 | What does forgot-password answer for a registered email, and does it really set the password to a fixed value? | FR-AUTH-13, NFR-07 | Spec text (D15); only an unknown email was tried |
| Q6 | Are « and » disabled at the ends of the list? | FR-CAT-02 | The paging step of the exploration script failed |
| Q7 | Does a parent category filter include its sub-categories? | FR-CAT-08 | Only a sub-category was ticked |
| Q8 | Can the quantity go above 99 or below 1 by typing, on the product page and in the cart? What does the field show? | FR-PROD-02, FR-CART-05 | Only the `min` and `max` attributes were seen |
| Q9 | What does the UI show for an unknown product ID? | FR-PROD-07 | Not tried |
| Q10 | After a login at checkout step 2, is the cart kept and does the flow continue? | FR-CHK-01 | Not tried in the checkout flow |
| Q11 | What should an empty cart show? | FR-CART-08 | Seen: nothing (D8) |
| Q12 | Are all 6 billing fields required? | FR-CHK-03 | Only State was emptied |
| Q13 | Is the billing address meant to come from the profile or from the postcode lookup? | FR-CHK-04 | The lookup replaced the profile data (D7) |
| Q14 | Is "Check payment" disabled for Credit Card with empty fields? What are the exact card formats? | FR-CHK-06, FR-CHK-07 | The button looked enabled in one screenshot; formats are not in the spec |
| Q15 | Is the cart empty after an order? | FR-CHK-11 | Not checked |
| Q16 | Does a password change take effect at once, and are a wrong confirmation and a weak password rejected? | FR-ACC-05 | Not tried, to keep the test account stable |
| Q17 | When is "Download PDF" enabled? | FR-ACC-09 | Seen disabled; the status call returned 400 |
| Q18 | What columns does My messages show? | FR-ACC-10 | The list was empty |
| Q19 | What is the success text of the contact form? Are 49, 50, 250 and 251 characters handled as stated, in the UI and in the API? | FR-CON-01, FR-CON-03, API-17 | No valid message was sent through the form; the API accepted 49 (D3) |
| Q20 | Do brand, category, product and user create, edit and delete work as described, and does the order status change persist? | FR-ADM-03, FR-ADM-04, FR-ADM-05, FR-ADM-07, FR-ADM-09, FR-ADM-10 | Admin pages were only read |
| Q21 | Does a token stop working after 300 seconds, and why did refresh return 500? | API-06, NFR-05, NFR-12 | Seen once in a long session (D12) |
| Q22 | What does the API return for another customer's invoice, invoice PDF, user record, favourite and message? | API-14, API-15, API-16, API-17, NFR-06 | Needs a second account |
| Q23 | Should the payment check reject an empty body and an unknown method? | API-19 | An empty body returned 200 (D4) |
| Q24 | Which status do no token and a customer token get on admin-only DELETE endpoints? Is an in-use brand refused with 409? | API-20 | Not tried |
| Q25 | Are the targets right: 2 000 ms (NFR-01), 5 seconds (NFR-02), 3 seconds (NFR-14)? Does plain HTTP redirect to HTTPS? | NFR-01, NFR-02, NFR-03, NFR-14 | No stakeholder; not tried |
| Q26 | On what schedule is the demo database reset? | Section 2.2 | Seen once: reset at 11:00:17 UTC |
| Q27 | Is registration without `dob`, phone or address accepted by the API, and does that skip the 18-year rule? | FR-AUTH-05, API-03 | The API requires only 4 fields (D19) |
| Q28 | Are a password without a digit and one without a lowercase letter rejected, and with which messages? | FR-AUTH-03 | Not probed |
| Q29 | Should the registration form say 6 or 8 characters? | FR-AUTH-03 | Help text 8, error text 6, API 8 (D1) |
| Q30 | What is the search rule: substring, whole word or word start? | FR-CAT-03, API-09 | "hammer" did not return "Sledgehammer" (D18) |
| Q31 | Are both ends of the price range inclusive? | FR-CAT-10 | No product at a limit was checked |
| Q32 | Does sorting hold across pages and with mixed letter case? | FR-CAT-06 | Only the first 4 names were seen |
| Q33 | What do "Compare Now" and "Clear All" do? | FR-CAT-16 | Only the bar was seen |
| Q34 | Which attachments does the contact form accept? | FR-CON-06 | Not tried |
| Q35 | Does a disabled account get 403 at login? | FR-AUTH-16 | Spec only |
| Q36 | Is it intended that anyone who knows a cart ID can read, change and delete the cart without a token? | API-11, NFR-06 | No cart call needs a token |
| Q37 | What does the UI do when the token expires while browsing and during checkout? | FR-AUTH-17 | Seen once: refresh 500 and order 422 (D12) |
| Q38 | Does the API refuse an out-of-stock product, a quantity of 100, a decimal and text? | API-12 | Not probed |
| Q39 | Do guests see `/auth/login` for `/account/profile` and `/account/invoices`, and guests and customers for `/admin/users` and `/admin/orders`? | FR-AUTH-14, FR-ADM-01 | Only `/account` and `/admin/dashboard` were tried |
| Q40 | Does the cart badge show the sum of quantities or the number of lines? | FR-CART-01 | The badge value was read only with quantity 1 |
| Q41 | When do `additional_discount_percentage`, `discount_percentage`, the eco discount and the location offer change a total? | FR-CART-03, API-13, NFR-13 | The fields exist; all were null or 0 |
| Q42 | What does `POST /invoices` return for a missing field, a bad method, an unknown or empty cart, no token, and the same cart twice? | API-13, FR-CHK-09 | Not probed; no response was saved |
| Q43 | Does guest checkout through `POST /invoices/guest` work? | API-21 | In the spec, not used by the UI |
| Q44 | Can a guest or a customer create or change brands, categories, products and order status through the API? | API-22 | The spec lists no token for most of these writes (D20) |
| Q45 | Does profile update reject an empty or over-long name and a duplicate email? Are the other length limits of the spec enforced? | FR-ACC-03, API-03 | Only first name 41 was probed |
| Q46 | What should an unknown URL show? Is the admin redirect from `/account` intended? | NFR-15, FR-AUTH-18 | Seen: silent redirect (D9) |
| Q47 | Does Change Password with empty fields give required-field messages? Is the admin Add User password meant to be visible? | FR-ACC-04, FR-ADM-10, NFR-04 | D14, D16 |

## 7. Differences found so far

A difference is not yet a defect. Task A7 checks each one again and classifies it as a possible defect or an SRS gap.

### 7.1 Between the UI, the API and the expected behaviour

| # | Difference | Requirement | Question |
| - | ----- | ----- | ----- |
| D1 | Register: help text says 8 characters, error text says 6, the API enforces 8 | FR-AUTH-03 | Q29 |
| D2 | `POST /users/register` accepts an email without "@" (201) | FR-AUTH-07 | Q3 |
| D3 | Contact: the UI needs 50 characters, the API accepts 49 | FR-CON-03, API-17 | Q19 |
| D4 | `POST /payment/check` with an empty body returns 200 "Payment was successful" | API-19 | Q23 |
| D5 | Forgot password tells a guest whether an email is registered | NFR-07, FR-AUTH-13 | Q5 |
| D6 | Another user's record: 404 with an authorisation text, where 403 is the usual answer | API-15 | Q22 |
| D7 | Checkout billing: the postcode lookup replaces the saved profile address | FR-CHK-04 | Q13 |
| D8 | The empty cart page shows no message | FR-CART-08 | Q11 |
| D9 | An unknown URL redirects to the home page with no message | NFR-15 | Q46 |
| D10 | The brief's spec URL `/docs/api-docs.json` returns 404; the spec is at `/docs` | — (documentation) | — |
| D11 | The UI lists products with the method `QUERY` and sends `"page":"0"`; the API answers `current_page` 1 | API-08, API-09 | — |
| D12 | Session longer than 300 seconds: `GET /users/refresh` → 500, `POST /invoices` → 422 | FR-AUTH-17, NFR-12 | Q21, Q37 |
| D13 | Admin order details: the date field is labelled "Invoice Number" | FR-ADM-05 | — |
| D14 | Change Password with empty fields shows "Your current password does not matches with the password." | FR-ACC-04 | Q47 |
| D15 | The spec says forgot-password "actually sets the password to `welcome02`": anyone could reset any account to a known password | FR-AUTH-13 | Q5 |
| D16 | Admin Add User shows the password field as plain text | FR-ADM-10, NFR-04 | Q47 |
| D17 | Error bodies are not uniform: key `error` (login, other user's record) or `message` (others); two shapes of 422 body | API-18 | — |
| D18 | Search "hammer" returns 6 products and not "Sledgehammer" | FR-CAT-03 | Q30 |
| D19 | The registration form requires 12 fields, the API only 4 | FR-AUTH-02, API-03 | Q27 |
| D20 | The spec lists no token for create and update of brands, categories and products | API-22 | Q44 |

### 7.2 Between the spec and the live API

The live value is used in the requirements above.

| Operation | Spec | Live | Requirement |
| ----- | ----- | ----- | ----- |
| `POST /users/login` | Example `expires_in` 120, `token_type` "Bearer" | `expires_in` 300, `token_type` "bearer" | API-01 |
| `POST /favorites` | 200 | 201 | API-16 |
| `POST /invoices` | 200 | 201 | API-13 |
| `POST /payment/check` | Only 200 listed | 422 for invalid card details | API-19 |
| `PUT /carts/{cartId}/product/quantity` | Body key `success` | Body `{"result":"item added or updated"}` | API-11 |
| `GET /products` | No `eco_friendly` parameter, no `co2_rating` sort | The UI sends both and the list changes | FR-CAT-11, FR-CAT-15 |
| `GET /users/{userId}` for another user | 401, 404, 405 listed | 404 `{"error":"You are not authorized to view this user."}` | API-15 |
| `POST /users/register` | `email` has `format: email` | Any string is accepted | FR-AUTH-07 |
