# Toolshop — Software Requirements Specification v1.0

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First draft written by the AI, one area per prompt, from the feature inventory and the OpenAPI spec | Task A2, `docs/prompts/02-srs-area.md` |

## 1. Introduction

### 1.1 Purpose

This document states what the Toolshop web application must do and how well, so that testers can derive acceptance criteria, test cases and automated tests from it. It is reverse-engineered: there is no product owner, so the live application and its API specification are the sources, and anything that could not be observed is an assumption marked `[verify]`.

### 1.2 Scope

| In scope | Out of scope |
| ----- | ----- |
| Web UI at https://practicesoftwaretesting.com (normal version) | The buggy version, except for defect hunting in task B9 |
| REST API at https://api.practicesoftwaretesting.com | Mobile apps (none exist) |
| Guest, customer and admin behaviour | "Sign in with Google" (third-party identity provider) |
| Registration, login, catalog, product details, cart, checkout, my account, contact, admin | The chat widget, the live shop activity widget and the promotional banners |
| Non-functional: performance, security, accessibility, compatibility, localisation | Real payment processing (payments are simulated), email delivery, PDF rendering quality |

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
| `[verify]` | The AI was not sure; a human must check this in the live app (task A7) |

### 1.4 References

| Ref | Document |
| ----- | ----- |
| R1 | `docs/evidence/feature-inventory.md` — what was seen in the live app on 2026-12-26 |
| R2 | `docs/evidence/openapi.json` — Toolshop API 5.0.0, OpenAPI 3.2.0, 88 operations |
| R3 | `docs/evidence/api-probe-run1.txt`, `api-probe-run2.txt` — raw API answers |
| R4 | `docs/evidence/ui-dump-*.txt` and `docs/evidence/screens/` — raw UI observations |

## 2. Overall description

### 2.1 User classes

| Class | Can do | Cannot do |
| ----- | ----- | ----- |
| Guest | Browse, search, filter, sort, view products, fill a cart, send a contact message, register, log in | Place an order, keep favourites, open `/account` or `/admin` |
| Customer | Everything a guest can, plus checkout, favourites, profile, invoices, messages | Open `/admin`, read other users' data |
| Admin | Manage brands, categories, products, orders, users, messages, settings; view reports | Open the customer account pages (`/account` redirects to login) |

### 2.2 Environment

- Single-page application (Angular 20) served over HTTPS, talking to a JSON REST API with JWT bearer tokens.
- Supported browsers for this project: current Chromium, Firefox and WebKit on desktop, viewport 1366 × 900.
- The environment is a shared public demo. Its database is reset on a schedule `[verify]` and other people use it at the same time.

### 2.3 Constraints

- No access to the source code, the database or the server logs: black-box testing only.
- Tests may create data only through the public UI and API, and must remove what they create where an endpoint allows it.
- The shared demo accounts must not be changed or locked.
- No email inbox is available, so flows that depend on an email cannot be completed.

### 2.4 Assumptions

Every assumption is listed in section 6 with a `[verify]` tag and is checked in task A7.

## 3. Functional requirements

Priorities: **P1** must work for release, **P2** important, **P3** nice to have.

### 3.1 Registration and login (AUTH)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-AUTH-01 | A guest can register a customer account | P1 | Given all 12 fields are valid, when Register is clicked, then `POST /users/register` returns 201 and the browser shows the login page `/auth/login` `[verify]`; the new email and password can log in | Screen: Register; API: POST /users/register |
| FR-AUTH-02 | Registration rejects empty required fields | P1 | When Register is clicked with all fields empty, then each of these messages is shown and no request is sent: "First name is required", "Last name is required", "Date of Birth is required", "Country is required", "Postcode is required", "House number is required", "Street is required", "City is required", "State is required", "Phone is required.", "Email is required", "Password is required" | Screen: Register |
| FR-AUTH-03 | Registration enforces the password policy | P1 | A password is accepted only if it has at least 8 characters, 1 uppercase letter, 1 lowercase letter, 1 digit and 1 symbol. 7 characters → "The password field must be at least 8 characters."; no symbol → "The password field must contain at least one symbol."; no uppercase → "The password field must contain at least one uppercase and one lowercase letter." | API: POST /users/register |
| FR-AUTH-04 | Registration rejects a password known from a data leak | P2 | Password `Welcome01!` → 422 "The given password has appeared in a data leak. Please choose a different password." | API: POST /users/register |
| FR-AUTH-05 | Registration enforces the age limits | P2 | Date of birth less than 18 years before today → "Customer must be 18 years old."; exactly 18 years → accepted `[verify]`; more than 75 years before today → rejected `[verify]` | API: POST /users/register; spec: "between 18 and 75 years ago" |
| FR-AUTH-06 | Registration rejects an email that is already registered | P1 | Registering an existing email → 409 "A customer with this email address already exists."; no second account is created | API: POST /users/register |
| FR-AUTH-07 | Registration rejects a malformed email | P2 | An email without "@" is rejected with a validation message `[verify]` (seen: the API accepted `not-an-email` with 201, difference D2) | Assumption `[verify]`; spec: `format: email` |
| FR-AUTH-08 | A customer can log in with email and password | P1 | Given a registered customer, when valid credentials are submitted, then the URL is `/account`, the heading is "My account" and the user menu shows the customer's first and last name | Screen: Login; API: POST /users/login |
| FR-AUTH-09 | Login rejects wrong credentials | P1 | Unknown email or wrong password → the message "Invalid email or password" is shown, the URL stays `/auth/login` and no user menu appears | Screen: Login |
| FR-AUTH-10 | Login validates its fields before sending | P2 | Both empty → "Email is required" and "Password is required". Email `not-an-email` → "Email format is invalid". Password of 1 character → "Password length is invalid" | Screen: Login |
| FR-AUTH-11 | An account is locked after repeated failed logins | P2 | After 3 `[verify]` failed logins in a row for one account, the next login with the correct password fails with status 423 and the message "Account locked, too many failed attempts. Please contact the administrator." `[verify]` | API: POST /users/login (423 in spec); Assumption `[verify]` for count and text |
| FR-AUTH-12 | A signed-in user can sign out | P1 | When "Sign out" is chosen, then the header shows "Sign in", `/account` redirects to `/auth/login`, and the previous token gets 401 on `GET /users/me` | Screen: user menu; API: GET /users/logout |
| FR-AUTH-13 | A guest can ask for a password reset | P3 | Empty email → "Email is required". Unknown email → "The selected email is invalid." Registered email → a confirmation message is shown `[verify]` | Screen: Forgot password; API: POST /users/forgot-password |
| FR-AUTH-14 | Pages that need a session redirect guests to login | P1 | A guest opening `/account`, `/account/profile`, `/account/invoices` or `/admin/dashboard` ends on `/auth/login` | Screen: Login (redirect seen) |
| FR-AUTH-15 | An admin who logs in lands on the admin dashboard | P2 | Given the admin account, when valid credentials are submitted, then the URL is `/admin/dashboard` and the user menu lists Dashboard, Brands, Categories, Products, Orders, Users, Messages, Settings | Screen: Login, Admin dashboard |

### 3.2 Product catalog (CAT)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-CAT-01 | The home page lists products as cards | P1 | The first page shows 9 cards; each has an image, a name, a price in the format `$<number with 2 decimals>` and a CO₂ badge | Screen: Home; API: GET /products |
| FR-CAT-02 | The list is paged | P1 | Clicking » on page 1 loads page 2 with a different first product; « is disabled on page 1 `[verify]`; » is disabled on the last page `[verify]` | Screen: Home |
| FR-CAT-03 | A user can search products by name | P1 | Searching "hammer" shows the caption "Searched for: hammer" and only products whose name contains "hammer" (case-insensitive); the count line reads "6 products found for 'hammer'" with the seeded data | Screen: Home; API: QUERY /products/search |
| FR-CAT-04 | A search with no match says so | P2 | Searching "zzzznotfound" shows "There are no products found." and 0 cards | Screen: Home |
| FR-CAT-05 | A search can be reset | P2 | After a search, clicking X clears the search box and the full list of 9 cards returns | Screen: Home |
| FR-CAT-06 | A user can sort by name | P2 | "Name (A - Z)" orders the names ascending, "Name (Z - A)" descending, compared case-insensitively over all pages | Screen: Home |
| FR-CAT-07 | A user can sort by price | P1 | "Price (Low - High)" orders prices ascending; "Price (High - Low)" descending; equal prices may appear in any order | Screen: Home |
| FR-CAT-08 | A user can filter by category | P1 | Ticking "Hammer" shows only products whose category is Hammer (7 with the seeded data); ticking a parent category shows products of all its sub-categories `[verify]`; unticking restores the list | Screen: Home; API: `by_category` |
| FR-CAT-09 | A user can filter by brand, combined with category | P2 | Ticking a brand shows only that brand's products; with "Hammer" also ticked, only products that match both are shown (6 for ForgeFlex Tools with the seeded data) | Screen: Home; API: `by_brand` |
| FR-CAT-10 | A user can limit the list to a price range | P2 | With the range set to min–max, every product shown has min ≤ price ≤ max; the default range is 1 to 100 and the scale is 0 to 200 | Screen: Home; API: `between=price,min,max` |
| FR-CAT-11 | A user can show only eco-friendly products | P3 | Ticking "Show only eco-friendly products" shows only cards with the "ECO" badge (10 with the seeded data) | Screen: Home; API: `eco_friendly` |
| FR-CAT-12 | A user can open a category page from the menu | P2 | Categories → Hand Tools opens `/category/hand-tools` with the heading "Category: Hand Tools" and only hand-tool products | Screen: Category |
| FR-CAT-13 | A user can see rental items | P3 | Categories → Rentals opens `/rentals` with the heading "Rentals" and the rental products (3 with the seeded data) | Screen: Rentals |
| FR-CAT-14 | Out-of-stock products are marked in the list | P2 | A product with `in_stock = false` shows the label "Out of stock" on its card | Screen: Home; API: `in_stock` |

### 3.3 Product details (PROD)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-PROD-01 | The details page shows the product data | P1 | The page shows the same name and price as `GET /products/{id}` returns, plus the description, the CO₂ badge and a "Specifications" table | Screen: Product details; API: GET /products/{productId} |
| FR-PROD-02 | A user can choose a quantity from 1 to 99 | P2 | The quantity starts at 1; "Increase quantity" adds 1; "Decrease quantity" subtracts 1; the value never goes below 1 or above 99 `[verify]` | Screen: Product details (`min=1`, `max=99`) |
| FR-PROD-03 | The page shows related products | P3 | A "Related products" section lists the products returned by `GET /products/{id}/related`; clicking one opens its details page | Screen: Product details |
| FR-PROD-04 | An out-of-stock product cannot be added to the cart | P1 | For a product with `in_stock = false`, the label "Out of stock" is shown and the "Add to cart" button, the quantity field and both quantity buttons are disabled | Screen: Product details |
| FR-PROD-05 | A customer can add a product to favourites | P2 | Signed in, clicking "Add to favourites" shows "Product added to your favorites list." and the product appears under `/account/favorites` | Screen: Product details |
| FR-PROD-06 | A guest cannot add favourites | P2 | Not signed in, clicking "Add to favourites" shows "Unauthorized, can not add product to your favorite list." and nothing is stored | Screen: Product details |
| FR-PROD-07 | An unknown product ID does not show a broken page | P3 | Opening `/product/<unknown id>` shows a "not found" message or redirects to the home page `[verify]`; the API returns 404 "Requested item not found" | API: GET /products/{productId}; Assumption `[verify]` for the UI |

### 3.4 Cart (CART)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-CART-01 | A user can add a product to the cart | P1 | Clicking "Add to cart" shows "Product added to shopping cart." and the cart badge shows the total number of items | Screen: Product details |
| FR-CART-02 | Adding the same product again increases its quantity | P2 | Adding quantity 1 and then quantity 2 of one product gives one cart line with quantity 3 | API: POST /carts/{id} |
| FR-CART-03 | The cart shows each line and the totals | P1 | Each line shows the product name, quantity, unit price and line total = quantity × unit price; the cart total = the sum of the line totals; all amounts have 2 decimals (2 × $14.15 → "$28.30") | Screen: Cart |
| FR-CART-04 | A user can change a quantity in the cart | P1 | Changing a quantity and leaving the field shows "Product quantity updated." and updates the line total and the cart total | Screen: Cart |
| FR-CART-05 | The cart quantity is limited to 1 to 99 | P2 | Quantity 0 or −1 is rejected: 422 "The quantity field must be at least 1." Quantity 100 is rejected `[verify]`; the old quantity is kept | Screen: Cart (`min=1`, `max=99`); API: PUT /carts/{cartId}/product/quantity |
| FR-CART-06 | A user can remove a line from the cart | P1 | Clicking the remove button shows "Product deleted." and the line disappears; the total is recalculated | Screen: Cart |
| FR-CART-07 | The cart survives a page reload and a login | P2 | After adding a product, reloading the page keeps the cart content `[verify]`; logging in afterwards keeps it too `[verify]` | Assumption `[verify]` |
| FR-CART-08 | An empty cart says it is empty | P3 | With no items, the cart page shows a message such as "The cart is empty. Nothing to display." `[verify]` (seen: only the step indicator, difference D8) | Assumption `[verify]` |

### 3.5 Checkout (CHK)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-CHK-01 | A guest must sign in before paying | P1 | At step 2 a guest sees the login form; after a valid login the same cart is still there and the flow continues at step 2 with "Proceed to checkout" `[verify]` | Screen: Checkout step 2 |
| FR-CHK-02 | A signed-in customer passes step 2 without logging in again | P1 | Step 2 shows "Hello <first name> <last name>, you are already logged in. You can proceed to checkout." and an enabled "Proceed to checkout" button | Screen: Checkout step 2 |
| FR-CHK-03 | The billing address is required | P1 | "Proceed to checkout" at step 3 is disabled while any of Country, Postal code, House number, Street, City or State is empty `[verify: only State was checked]`, and enabled when all are filled | Screen: Checkout step 3 |
| FR-CHK-04 | The billing address is pre-filled from the profile | P2 | At step 3 the fields show the street, city, state, country and postal code stored in the customer's profile `[verify]` (seen: the postcode lookup replaced street, city and state, difference D7) | Assumption `[verify]` |
| FR-CHK-05 | The customer can choose one of 5 payment methods | P1 | The list offers exactly: Bank Transfer, Cash on Delivery, Credit Card, Buy Now Pay Later, Gift Card; "Check payment" is disabled until one is chosen | Screen: Checkout step 4 |
| FR-CHK-06 | Each payment method asks for its own details | P2 | Bank Transfer: Bank Name, Account Name, Account Number. Credit Card: Credit Card Number, Expiration Date, CVV, Card Holder Name. Buy Now Pay Later: Monthly Installments (3, 6, 9, 12). Gift Card: Gift Card Number (max 16 characters), Validation Code (max 4 characters). Cash on Delivery: none. "Check payment" stays disabled until the shown fields are valid `[verify for Credit Card]` | Screen: Checkout step 4 |
| FR-CHK-07 | Credit card details are validated | P2 | A number that is not in the format `0000-0000-0000-0000` `[verify]`, an expiry date that is not after today, or a CVV that is not 3 or 4 digits `[verify]` is rejected with a field message and the order is not placed | API: POST /payment/check (422 seen) |
| FR-CHK-08 | A valid payment is confirmed | P1 | With Cash on Delivery, clicking "Check payment" shows "Payment was successful" and the button text becomes "Confirm" | Screen: Checkout step 4 |
| FR-CHK-09 | Confirming places the order | P1 | Clicking "Confirm" shows "Thanks for your order! Your invoice number is INV-<4-digit year><6 digits>." and `POST /invoices` returns 201 | Screen: Checkout step 4; API: POST /invoices |
| FR-CHK-10 | A placed order appears in the customer's invoices with the cart total | P1 | The new invoice number is listed under `/account/invoices`; its total equals the cart total shown at step 1 | Screen: Invoices |
| FR-CHK-11 | The cart is empty after an order | P2 | After the confirmation message, the cart badge is gone and `/checkout` shows no lines `[verify]` | Assumption `[verify]` |

### 3.6 My account (ACC)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-ACC-01 | A customer sees an account overview | P2 | `/account` shows the heading "My account" and links to Favorites, Profile, Invoices and Messages; each link opens its page | Screen: My account |
| FR-ACC-02 | A customer can view their profile | P1 | `/account/profile` shows the first name, last name, email, phone, street, postal code, city, state and country that `GET /users/me` returns | Screen: Profile; API: GET /users/me |
| FR-ACC-03 | A customer can update their profile | P1 | Changing a field and clicking "Update Profile" shows "Your profile is successfully updated!"; after a reload the new value is shown | Screen: Profile; API: PUT /users/{userId} |
| FR-ACC-04 | Changing the password needs the current password | P1 | With a wrong current password, "Change Password" shows "Your current password does not matches with the password." and the old password still logs in | Screen: Profile; API: POST /users/change-password |
| FR-ACC-05 | A customer can change their password | P2 | With the right current password and a new password that meets FR-AUTH-03 entered twice, the change succeeds; the old password no longer logs in and the new one does `[verify]` | Screen: Profile; Assumption `[verify]` for the result |
| FR-ACC-06 | A customer can see and remove favourites | P2 | `/account/favorites` lists each favourite with name and description; clicking delete removes it from the list and `DELETE /favorites/{id}` returns 204 | Screen: Favorites |
| FR-ACC-07 | A customer sees only their own invoices | P1 | `/account/invoices` lists the customer's invoices with Invoice Number, Billing Address, Invoice Date and Total; an invoice of another user is never listed and cannot be opened by ID | Screen: Invoices; API: GET /invoices |
| FR-ACC-08 | A customer can open an invoice | P2 | "Details" shows the invoice number, date, total, billing address, payment method and one line per product with quantity, price and line total | Screen: Invoice details |
| FR-ACC-09 | A customer can download an invoice as PDF | P3 | "Download PDF" becomes enabled once the PDF is generated `[verify]` and downloads a PDF file named after the invoice number `[verify]` (seen: disabled, status call returned 400) | Screen: Invoice details; API: GET /invoices/{invoice_number}/download-pdf |
| FR-ACC-10 | A customer can see the messages they sent | P3 | `/account/messages` lists the customer's contact messages with subject, status and date `[verify]` | Screen: Messages; Assumption `[verify]` for columns |

### 3.7 Contact (CON)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-CON-01 | A guest can send a contact message | P2 | With first name, last name, a valid email, a subject and a message of 50 to 250 characters, clicking Send shows "Thanks for your message! We will contact you shortly." `[verify]` | Screen: Contact; API: POST /messages; Assumption `[verify]` for the text |
| FR-CON-02 | The contact form rejects empty required fields | P2 | Clicking Send on an empty form shows "First name is required", "Last name is required", "Email is required", "Subject is required", "Message is required" | Screen: Contact |
| FR-CON-03 | The message length is limited | P2 | Fewer than 50 characters → "Message must be minimal 50 characters"; 50 characters → accepted; more than 250 characters → rejected `[verify]` | Screen: Contact; spec: `maxLength: 250` |
| FR-CON-04 | A signed-in customer does not re-enter name and email | P3 | Signed in, the form shows only Subject, Message and Attachment; the message is stored under the customer's account | Screen: Contact |
| FR-CON-05 | A sent message reaches the admin | P2 | A sent message appears in `/admin/messages` with the sender's name, the subject and the status "NEW" | Screen: Admin messages |

### 3.8 Administration (ADM)

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| FR-ADM-01 | Only an admin can open the admin pages | P1 | A guest or a customer opening `/admin/dashboard`, `/admin/users` or `/admin/orders` ends on `/auth/login`; an admin sees the page | Screen: Admin (redirects seen) |
| FR-ADM-02 | The dashboard shows the latest orders | P2 | `/admin/dashboard` shows a table with Invoice Number, Billing Address, Invoice Date, Status and Total for orders with status AWAITING_FULFILLMENT | Screen: Admin dashboard |
| FR-ADM-03 | An admin can manage brands | P2 | The list shows Id, Name, Slug. "Add Brand" with empty fields shows "Name is required" and "Slug is required". A valid brand is saved and appears in the list `[verify]`; it can be edited and deleted `[verify]` | Screen: Admin brands |
| FR-ADM-04 | An admin can manage products | P2 | The list shows Id, Name, Stock, Price with 9 rows per page and a search. A product can be added with name, description, stock, price, brand, category and image `[verify]` | Screen: Admin products |
| FR-ADM-05 | An admin can change an order's status | P2 | The order details offer AWAITING_FULFILLMENT, ON_HOLD, AWAITING_SHIPMENT, SHIPPED, COMPLETED; choosing one and clicking "Update status" stores it and the list shows the new status `[verify]` | Screen: Admin order details |
| FR-ADM-06 | An admin can list and search users | P2 | `/admin/users` lists Id, Name, Email with 15 rows per page; searching a name shows only matching users | Screen: Admin users; API: GET /users/search |
| FR-ADM-07 | An admin can read contact messages | P3 | `/admin/messages` lists Name, Subject, Status, Date; "Details" opens the message and allows a reply `[verify]` | Screen: Admin messages |
| FR-ADM-08 | An admin can view sales reports | P3 | Reports → Statistics shows tables for best-selling categories, most purchased products and customers by country | Screen: Admin reports |

## 4. API requirements

Base URL `https://api.practicesoftwaretesting.com`. Bodies are JSON. Protected endpoints need `Authorization: Bearer <token>`.

| ID | Requirement | Priority | Acceptance criteria | Source |
| ----- | ----- | ----- | ----- | ----- |
| API-01 | Login issues a bearer token | P1 | `POST /users/login` with valid credentials → 200 with `access_token` (non-empty string), `token_type` = "bearer", `expires_in` = 300 | API: POST /users/login |
| API-02 | Login rejects invalid credentials | P1 | Unknown email or wrong password → 401 `{"error":"Unauthorized"}`; empty body → 401 `{"error":"Invalid login request"}`; no token in the answer | API: POST /users/login |
| API-03 | Registration validates and creates a user | P1 | Valid body → 201 with `id`, `first_name`, `last_name`, `email`, `address`; no `password` field in the answer. Missing required field → 422 with a message per field. Duplicate email → 409 | API: POST /users/register |
| API-04 | Protected endpoints reject requests without a valid token | P1 | `GET /users/me`, `GET /invoices`, `GET /favorites`, `POST /favorites`, `GET /messages` with no token or a malformed token → 401 `{"message":"Unauthorized"}` | API: security `apiAuth` |
| API-05 | Admin endpoints reject a customer token | P1 | `GET /users`, `GET /reports/total-sales-of-years` with a customer token → 403 `{"message":"Forbidden"}` | API: GET /users, GET /reports/* |
| API-06 | A token can be refreshed and expires | P2 | `GET /users/refresh` → 200 with a new `access_token`; the old token then gets 401. A token older than 300 seconds gets 401 `[verify]` | API: GET /users/refresh |
| API-07 | Logout invalidates the token | P1 | `GET /users/logout` → 200 `{"message":"Successfully logged out"}`; the same token then gets 401 on `GET /users/me` | API: GET /users/logout |
| API-08 | The product list is paged | P1 | `GET /products` → 200 with `current_page`, `data`, `from`, `to`, `per_page` = 9, `total`, `last_page` = ceil(total / 9); `?page=2` returns the next 9; a page beyond `last_page` → 200 with an empty `data` | API: GET /products |
| API-09 | The product list can be filtered and sorted | P2 | `by_category`, `by_brand`, `between=price,<min>,<max>`, `is_rental`, `sort=<name or price>,<asc or desc>` each restrict or order `data` as named; `GET /products/search?q=<text>` returns products whose name contains the text | API: GET /products, GET /products/search |
| API-10 | A product can be read by ID | P1 | `GET /products/{id}` → 200 with `id`, `name`, `description`, `price` (number), `in_stock` (boolean), `brand`, `category`, `product_image`; unknown ID → 404 `{"message":"Requested item not found"}` | API: GET /products/{productId} |
| API-11 | A cart can be created, filled, changed and deleted | P1 | `POST /carts` → 201 with `id`. `POST /carts/{id}` with `product_id` and `quantity` → 200 `{"result":"item added or updated"}`. `GET /carts/{id}` → 200 with `cart_items[]` holding `quantity`, `product_id`, `product`. `PUT /carts/{id}/product/quantity` → 200. `DELETE /carts/{id}/product/{productId}` → 204. `DELETE /carts/{id}` → 204, then `GET` → 404 | API: /carts |
| API-12 | The cart validates its input | P2 | Quantity 0 or negative → 422 "The quantity field must be at least 1."; missing quantity → 422 "The quantity field is required."; unknown product → 422 "The selected product id is invalid."; unknown cart → 404 | API: /carts |
| API-13 | An order can be placed from a cart | P1 | `POST /invoices` with a token, a `cart_id` holding at least 1 item, the 5 billing fields, a `payment_method` and `payment_details` → 201 with `id`, `invoice_number` matching `INV-\d{10}`, `total` = sum of quantity × price, `user_id` = the caller. Without a token → 401. A missing billing field → 422 `[verify]` | API: POST /invoices |
| API-14 | A customer can read only their own invoices | P1 | `GET /invoices` with a customer token lists only invoices whose `user_id` is the caller; `GET /invoices/{id}` for another user's invoice → 404 or 403 `[verify]`, never 200 | API: GET /invoices, GET /invoices/{invoiceId} |
| API-15 | A customer can read and change only their own user record | P1 | `GET /users/{own id}` → 200; `GET /users/{other id}` → not 200 (seen: 404 "You are not authorized to view this user."); `PUT /users/{other id}` → not 200 `[verify]` | API: GET /users/{userId}, PUT /users/{userId} |
| API-16 | Favourites are per customer and unique | P2 | `POST /favorites` → 201 with `id`, `product_id`, `user_id`; the same product again → 409 `{"message":"Duplicate Entry"}`; `GET /favorites` lists only the caller's; `DELETE /favorites/{id}` → 204 | API: /favorites |
| API-17 | A contact message is validated and stored | P2 | `POST /messages` with `subject` and `message` (and `name`, `email` when not signed in) → 200 with `id` and `status` = "NEW"; missing subject or message → 422 | API: POST /messages |
| API-18 | Errors use consistent status codes and bodies | P2 | Unknown ID → 404 `{"message":"Requested item not found"}`; unsupported method → 405 `{"message":"Method is not allowed for the requested route"}`; every error body is JSON | API: all |
| API-19 | The payment check validates the payment details | P2 | Valid details → 200 `{"message":"Payment was successful"}`; credit card with a bad number, a past expiry or a bad CVV → 422 with one message per field; an empty body is rejected with 422 `[verify]` (seen: 200, difference D4) | API: POST /payment/check |
| API-20 | Only an admin can delete catalog and user records | P2 | `DELETE /brands/{id}`, `DELETE /categories/{id}`, `DELETE /products/{id}`, `DELETE /users/{id}` without a token → 401; with a customer token → 403 `[verify]`; with an admin token → 204 | API: DELETE endpoints (security `apiAuth`) |

## 5. Non-functional requirements

| ID | Category | Requirement | Measure |
| ----- | ----- | ----- | ----- |
| NFR-01 | Performance (API) | Catalog reads answer within a time limit | 95th percentile of `GET /products` response time ≤ 2 000 ms, measured over 100 requests with 5 parallel clients `[verify: target is an assumption]` |
| NFR-02 | Performance (UI) | The home page becomes usable within a time limit | On Chromium desktop, the first product card is visible ≤ 5 seconds after navigation starts, in 9 of 10 runs |
| NFR-03 | Security (transport) | All traffic is encrypted | Every request made by the UI uses `https://`; `http://practicesoftwaretesting.com` redirects to HTTPS (status 301 or 308) `[verify]` |
| NFR-04 | Security (secrets) | Passwords are never returned or shown | No API answer contains a `password` field; password inputs have `type="password"` until the user clicks the show button |
| NFR-05 | Security (session) | Sessions are short-lived | `expires_in` = 300 seconds; a request with a token older than 300 seconds returns 401 `[verify]` |
| NFR-06 | Security (access control) | A user can reach only their own data | 0 of the cross-user requests in API-14 and API-15 return another user's data |
| NFR-07 | Security (privacy) | The app does not reveal which emails are registered | Login returns the same message for an unknown email and a wrong password; forgot-password returns the same answer for known and unknown emails `[verify]` (seen: "The selected email is invalid.", difference D5) |
| NFR-08 | Accessibility | Key pages have no serious accessibility problems | 0 axe-core violations of impact "critical" or "serious" for WCAG 2.1 A and AA on Home, Login, Register, Product details and Cart |
| NFR-09 | Accessibility (forms) | Every form field has a label | 100% of visible inputs on Login, Register, Contact and Checkout have an accessible name (axe rule `label` passes) |
| NFR-10 | Compatibility | The main journey works in three browser engines | All P1 UI tests pass on current Chromium, Firefox and WebKit at 1366 × 900 |
| NFR-11 | Localisation | The UI is offered in 7 languages | The language menu lists DE, EL, EN, ES, FR, NL, TR; choosing DE shows "Kontakt" and "Einloggen" in the header without a reload |
| NFR-12 | Reliability | The main journey causes no server errors | 0 responses with status ≥ 500 during the P1 end-to-end journey (browse → cart → checkout → invoice) |
| NFR-13 | Data integrity | Money is shown and calculated to the cent | Every price and total has exactly 2 decimals; cart total and invoice total equal the sum of quantity × unit price with a difference of 0.00 |
| NFR-14 | Usability (feedback) | Every user action that changes data gives feedback | Add to cart, update quantity, remove line, update profile and place order each show their message from section 3 within 3 seconds |

## 6. Open questions

Every item is an assumption or an unexplained observation. Each is checked in the live app in task A7.

| # | Question | Requirement | Why it is open |
| - | ----- | ----- | ----- |
| Q1 | Where does the UI go after a successful registration? | FR-AUTH-01 | Registration was done through the API, not the form |
| Q2 | Is a date of birth exactly 18 years ago accepted, and is there an upper limit of 75 years? | FR-AUTH-05 | Only age 17 was tried; the upper limit is only in the spec text |
| Q3 | Should a malformed email be rejected at registration? | FR-AUTH-07 | The spec says `format: email`; the API accepted `not-an-email` (D2) |
| Q4 | After how many failed logins is an account locked, and what is the message? | FR-AUTH-11 | The spec lists 423 but gives no count |
| Q5 | What does forgot-password answer for a registered email? | FR-AUTH-13, NFR-07 | Only an unknown email was tried, to avoid sending mail |
| Q6 | Are « and » disabled at the ends of the list? | FR-CAT-02 | The paging step of the exploration script failed |
| Q7 | Does a parent category filter include its sub-categories? | FR-CAT-08 | Only a sub-category was ticked |
| Q8 | Can the quantity go above 99 by typing, in the product page and in the cart? | FR-PROD-02, FR-CART-05 | Only the `max` attribute was seen |
| Q9 | What does the UI show for an unknown product ID? | FR-PROD-07 | Not tried |
| Q10 | Does the cart survive a reload and a login? | FR-CART-07, FR-CHK-01 | Not tried |
| Q11 | What should an empty cart show? | FR-CART-08 | Seen: nothing (D8) |
| Q12 | Are all 6 billing fields required? | FR-CHK-03 | Only State was emptied |
| Q13 | Is the billing address meant to come from the profile or from the postcode lookup? | FR-CHK-04 | The lookup replaced the profile data (D7) |
| Q14 | Is "Check payment" disabled for Credit Card with empty fields? What are the exact card formats? | FR-CHK-06, FR-CHK-07 | The button looked enabled in one screenshot; formats are not in the spec |
| Q15 | Is the cart empty after an order? | FR-CHK-11 | Not checked |
| Q16 | Does a password change take effect at once? | FR-ACC-05 | Not tried, to keep the test account stable |
| Q17 | When is "Download PDF" enabled? | FR-ACC-09 | Seen disabled; the status call returned 400 |
| Q18 | What columns does My messages show? | FR-ACC-10 | The list was empty |
| Q19 | What is the success text of the contact form, and is 250 the maximum length? | FR-CON-01, FR-CON-03 | No valid message was sent through the form |
| Q20 | Do brand and product create, edit and delete work as described, and does the order status change persist? | FR-ADM-03, FR-ADM-04, FR-ADM-05, FR-ADM-07 | Admin pages were only read |
| Q21 | Does a token really stop working after 300 seconds, and why did refresh return 500? | API-06, NFR-05 | Seen once in a long session (D12) |
| Q22 | What does the API return for another user's invoice, and for updating another user? | API-14, API-15 | Needs a second account |
| Q23 | Should the payment check reject an empty body? | API-19 | It returned 200 (D4) |
| Q24 | Which status does a customer token get on admin-only DELETE endpoints? | API-20 | Not tried |
| Q25 | Is 2 000 ms the right target, and does plain HTTP redirect to HTTPS? | NFR-01, NFR-03 | No stakeholder; not tried |
| Q26 | On what schedule is the demo database reset? | Section 2.2 | Seen once: reset at 11:00:17 UTC |
