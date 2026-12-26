# Toolshop — feature inventory

What was seen in the live app, page by page. This is the input for the SRS (task A2).

| Item | Value |
| ----- | ----- |
| App | https://practicesoftwaretesting.com (footer: "v2.5, Built 2026-12-22, Angular 20.0.5"; page title says "Toolshop - v5.0") |
| API | https://api.practicesoftwaretesting.com (spec title "Toolshop API", version 5.0.0) |
| Explored on | 2026-12-26, Chromium 1366 × 900, language EN |
| Explored as | Guest, registered customer (own account), admin (public demo admin, read-only) |
| How | Playwright scripts in `docs/evidence/tools/`; raw output in `docs/evidence/ui-dump-*.txt` and `docs/evidence/api-probe-run*.txt` |
| Screenshots | `docs/evidence/screens/` (email, TOTP key, QR code and other users' names are masked) |

Messages are quoted exactly as shown. `[data-test]` values are the attributes found in the page.

---

## Global: header, footer, navigation

- Roles: all
- Header links: Home (`nav-home`), Categories menu (`nav-categories`): Hand Tools, Power Tools, Other, Special Tools, Rentals; Contact (`nav-contact`); Sign in (`nav-sign-in`) for guests
- Signed-in customer: user menu (`nav-menu`) shows the full name, with My account, My favorites, My profile, My invoices, My messages, Sign out
- Signed-in admin: user menu shows Dashboard, Brands, Categories, Products, Orders, Users, Messages, Settings, Sign out; a "Reports" sub-menu
- Cart icon (`nav-cart`) with a count badge (`cart-quantity`) appears only when the cart has items
- Language menu (`language-select`): DE, EL, EN, ES, FR, NL, TR. Choosing DE changes navigation labels ("Start", "Kategorien", "Kontakt", "Einloggen")
- Extra widgets on every page: "Open chat" (`chat-toggle`), "Show live shop activity" (`live-activity-toggle`), banners "Testing Guide" and "Bug Hunting"
- Unknown route (`/this-page-does-not-exist`): redirects to `/` with no "not found" message; the console logs an Angular routing error
- Screenshots: `home-guest.png`, `nav-categories-open.png`, `language-menu-open.png`, `home-german.png`, `account-nav-menu-open.png`, `admin-nav-menu-open.png`, `unknown-route.png`

## Page: Home / product catalog (`/`)

- Roles: all
- Shows 9 product cards per page, each with image, name (`product-name`), CO₂ rating badge A–E (`co2-rating-badge`), price (`product-price`, format "$14.15"), "Out of stock" label (`out-of-stock`) when not in stock, "ECO" badge (`eco-badge`) on eco-friendly products, a Compare button (`compare-btn`)
- Sort (`sort`): "Name (A - Z)", "Name (Z - A)", "Price (High - Low)", "Price (Low - High)", "CO₂ Rating (A - E)", "CO₂ Rating (E - A)"
- Price range slider: scale 0 to 200, default selection 1 to 100
- Search (`search-query`, `search-submit`, reset `search-reset`)
  - "hammer" → caption "Searched for: hammer", "6 products found for 'hammer'"
  - no match → "0 products found for 'zzzznotfound'" and "There are no products found." (`no-results`)
  - reset → the full list returns (9 on the page)
- Filters: category checkboxes (3 parents: Hand Tools with 7 sub-categories, Power Tools with 4, Other with 5; 16 sub-categories and 19 categories in total), brand checkboxes (ForgeFlex Tools, MightyCraft Hardware), "Show only eco-friendly products" (`eco-friendly-filter`)
  - Category "Hammer" → 7 products; plus brand "ForgeFlex Tools" → 6 products (filters combine with AND)
  - Eco-friendly → 10 products
- Pagination: «, page numbers, » (`pagination-prev`, `pagination-next`). 5 pages with the default price range
- Compare: selecting 2 products shows a "Clear All" button (`clear-comparison`)
- API calls seen: `QUERY /products` with a JSON body, for example `{"page":"0","sort":"price,asc","between":"price,1,100","is_rental":"false"}`; `by_category`, `by_brand`, `eco_friendly` are added by the filters. Also `GET /categories/tree`, `GET /brands`, `QUERY /products/search`
- API facts: `GET /products` returns `current_page`, `data`, `from`, `to`, `per_page` (9), `total` (50), `last_page` (6). A page beyond the last returns 200 with an empty `data` array. An empty search (`q=`) returns 0 products
- Note: the catalog shows 5 pages while the API reports 6, because the UI always sends the price range 1 to 100
- Screenshots: `home-guest.png`, `search-hammer.png`, `search-no-results.png`, `sort-co2-rating.png`, `filter-category-and-brand.png`, `filter-eco-friendly.png`, `compare-two-selected.png`

## Page: Category (`/category/hand-tools`) and Rentals (`/rentals`)

- Roles: all
- Category page: heading "Category: Hand Tools", same cards, sort and filters, limited to that category's sub-categories; no search box and no price slider
- Rentals page: heading "Rentals", 3 items (Excavator, Bulldozer, Crane), no sort, filter or pagination
- Screenshots: `category-hand-tools.png`, `rentals.png`

## Page: Product details (`/product/<id>`)

- Roles: all
- Shows name (`product-name`), price (`unit-price`), CO₂ badge, description (`product-description`), a "Specifications" table (`product-specs`), "Related products" cards
- Quantity (`quantity`): number input, default 1, `min=1`, `max=99`; buttons "Decrease quantity" and "Increase quantity". After + + − the value is 2
- Actions: "Add to cart" (`add-to-cart`), "Add to favourites" (`add-to-favorites`), "Compare" (`add-to-compare`)
- Messages seen:
  - "Product added to shopping cart." (toast, after Add to cart)
  - "Unauthorized, can not add product to your favorite list." (guest clicks Add to favourites)
  - "Product added to your favorites list." (signed-in customer)
- Out-of-stock product: label "Out of stock"; quantity field, both quantity buttons and "Add to cart" are disabled; "Add to favourites" stays enabled
- API calls seen: `GET /products/<id>`, `GET /products/<id>/related`, `POST /carts` (201), `POST /carts/<id>` (200), `POST /favorites` (401 guest, 201 customer)
- Screenshots: `product-detail.png`, `product-added-to-cart-toast.png`, `product-favorite-as-guest.png`, `product-added-to-favorites.png`, `product-out-of-stock.png`

## Page: Checkout step 1 — Cart (`/checkout`)

- Roles: all
- Step indicator: 1 Cart, 2 Sign in, 3 Billing Address, 4 Payment
- Table columns: Item, Quantity, Price, Total. Per line: title (`product-title`), quantity input (`product-quantity`, `min=1`, `max=99`), unit price (`product-price`), line total (`line-price`), a remove button. Cart total (`cart-total`)
- 2 × $14.15 shows line total "$28.30" and cart total "$28.30"
- Actions: "Continue Shopping" (`continue-shopping`), "Proceed to checkout" (`proceed-1`)
- Messages seen: "Product quantity updated." (after changing the quantity), "Product deleted." (after removing a line)
- Empty cart: the page shows only the step indicator; no "cart is empty" text and no buttons
- API calls seen: `GET /carts/<id>`, `PUT /carts/<id>/product/quantity`, `DELETE /carts/<id>/product/<id>` (204)
- API facts: adding the same product again adds the quantities (1 + 2 = 3). Quantity 0 or −1 → 422 "The quantity field must be at least 1." Unknown product → 422 "The selected product id is invalid." No quantity → 422 "The quantity field is required." Unknown cart → 404 "Requested item not found". No token is needed for any cart call
- Screenshots: `cart-step1-guest.png`, `cart-quantity-updated.png`, `cart-after-remove.png`, `checkout-empty-cart.png`, `checkout-step1-cart.png`

## Page: Checkout step 2 — Sign in

- Roles: all
- Guest: a login form (email, password, Login) with links "Register your account" and "Forgot your Password?"
- Signed-in customer: "Hello Soma Das, you are already logged in. You can proceed to checkout." and "Proceed to checkout" (`proceed-2`)
- Screenshots: `checkout-step2-guest-sign-in.png`, `checkout-step2-signed-in.png`

## Page: Checkout step 3 — Billing address

- Roles: customer
- Fields: Country (`country`, select), Postal code (`postal_code`), House number (`house_number`), Street (`street`), City (`city`), State (`state`)
- Hint: "Enter country, postal code and house number. We will fill in the rest ..." The form calls `GET /postcode-lookup?country=BD&postcode=1207&house_number=12` and overwrites street, city and state with the answer ("Evangeline Lock", "South Claudineton", "New Hampshire"), replacing the profile address ("Test Street 1", "Dhaka", "Dhaka")
- "Proceed to checkout" (`proceed-3`) is disabled while State is empty
- Screenshots: `checkout-step3-billing.png`, `checkout-step3-billing-state-empty.png`

## Page: Checkout step 4 — Payment

- Roles: customer
- Payment Method (`payment-method`): "Bank Transfer", "Cash on Delivery", "Credit Card", "Buy Now Pay Later", "Gift Card"
- Extra fields per method:
  - Bank Transfer: Bank Name (`bank_name`), Account Name (`account_name`), Account Number (`account_number`)
  - Credit Card: Credit Card Number (`credit_card_number`), Expiration Date (`expiration_date`), CVV (`cvv`), Card Holder Name (`card_holder_name`)
  - Buy Now Pay Later: Monthly Installments (`monthly_installments`): 3, 6, 9 or 12
  - Gift Card: Gift Card Number (`gift_card_number`, maxlength 16), Validation Code (`validation_code`, maxlength 4)
  - Cash on Delivery: no extra fields
- Button (`finish`): "Check payment", disabled until a method is chosen and its fields are filled; after success it reads "Confirm"
- Messages seen: "Payment was successful" (`payment-success-message`), then after Confirm: "Thanks for your order! Your invoice number is INV-2026000009."
- API calls seen: `POST /payment/check` (200 `{"message":"Payment was successful"}`), `POST /invoices` (201)
- API facts: `POST /payment/check` with an empty body returns 200 "Payment was successful". An invalid credit card returns 422 with field errors (number format, expiry "must be a date after today", CVV format)
- Observation to verify: in one session that lasted longer than 5 minutes, `GET /users/refresh` returned 500 and `POST /invoices` returned 422, and no order was created. Not reproduced in a short session
- Screenshots: `checkout-step4-payment.png`, `checkout-payment-*.png`, `checkout-payment-success.png`, `checkout-after-confirm.png`

## Page: Login (`/auth/login`)

- Roles: guest
- Fields: Email address * (`email`, required), Password * (`password`, masked, with a show/hide button)
- Actions: Login (`login-submit`), "Sign in with Google", link "Register your account" (`register-link`), link "Forgot your Password?" (`forgot-password-link`)
- Messages seen:
  - "Email is required" (`email-error`), "Password is required" (`password-error`) — empty submit
  - "Email format is invalid", "Password length is invalid" — email `not-an-email`, password `x`
  - "Invalid email or password" (`login-error`) — unknown user
- After a successful login the customer lands on `/account`; the admin lands on `/admin/dashboard`
- API facts: `POST /users/login` → 200 `{"access_token", "token_type":"bearer", "expires_in":300}`. Unknown user → 401 `{"error":"Unauthorized"}`. Empty body → 401 `{"error":"Invalid login request"}`. The spec also lists 423 "Account locked, too many failed attempts" and 403 "Account disabled" (not triggered)
- Screenshots: `login.png`, `login-empty-submit.png`, `login-invalid-email-format.png`, `login-wrong-credentials.png`

## Page: Register (`/auth/register`)

- Roles: guest
- Heading: "Customer registration"
- Fields (all required): First name (`first-name`), Last name (`last-name`), Date of Birth * (`dob`, placeholder "YYYY-MM-DD"), Country (`country`, select), Postal code (`postal_code`), House number (`house_number`), Street (`street`), City (`city`), State (`state`), Phone (`phone`), Email address (`email`), Password (`password`, with show/hide)
- Hint: "Choose your country and enter the postal code and house number. Street, city and state will be filled in automatically."
- Password help text: "Be at least 8 characters long", "Contain both uppercase and lowercase letters", "Include at least one number", "Have at least one special symbol (e.g., @, #, $, etc.)". Strength meter: Weak, Moderate, Strong, Very Strong, Excellent
- Messages seen on empty submit: "First name is required", "Last name is required", "Please enter a valid date in YYYY-MM-DD format.", "Date of Birth is required", "Country is required", "Postcode is required", "House number is required", "Street is required", "City is required", "State is required", "Phone is required.", "Email is required", "Password is required", "Password must be minimal 6 characters long.", "Password can not include invalid characters."
- Difference seen: the help text says 8 characters, the error says 6 characters, the API enforces 8
- API facts (`POST /users/register`):
  - 201 returns the user with `id`
  - 422 "The password field must be at least 8 characters." (7 characters)
  - 422 "The password field must contain at least one symbol."
  - 422 "The password field must contain at least one uppercase and one lowercase letter."
  - 422 "The given password has appeared in a data leak. Please choose a different password."
  - 422 "Customer must be 18 years old." (age 17)
  - 422 "The first name field must not be greater than 40 characters." (41 characters)
  - 409 "A customer with this email address already exists."
  - Difference seen: an email without "@" (`not-an-email`) is accepted with 201
- Screenshots: `register.png`, `register-empty-submit.png`, `register-weak-password.png`, `register-strong-password.png`

## Page: Forgot password (`/auth/forgot-password`)

- Roles: guest
- Fields: Email address * (`email`). Action: "Set New Password" (`forgot-password-submit`)
- Messages seen: "Email is required" (empty), "The selected email is invalid." (unknown email; `POST /users/forgot-password` → 422)
- Note: the answer reveals whether an email is registered
- Screenshots: `forgot-password.png`, `forgot-password-empty.png`, `forgot-password-unknown-email.png`

## Page: My account (`/account`)

- Roles: customer. A guest is redirected to `/auth/login`. An admin opening `/account` is also sent to `/auth/login`
- Heading "My account" with 4 tiles: Favorites (`nav-favorites`), Profile (`nav-profile`), Invoices (`nav-invoices`), Messages (`nav-messages`)
- Screenshots: `account-home.png`, `account-as-guest-redirect.png`, `account-as-admin.png`

## Page: Profile (`/account/profile`)

- Roles: customer
- Profile fields: First name, Last name, Email address, Phone, Street, Postal code, City, State, Country (free text here, a select on Register). Action: "Update Profile" (`update-profile-submit`)
- Password section: Current Password (`current-password`), New Password (`new-password`), Confirm New Password (`new-password-confirm`), same help text as Register. Action: "Change Password" (`change-password-submit`)
- Two-factor section: "Set up Two-Factor Authentication", a QR code, a manual key, TOTP code field (`totp-code`), "Verify TOTP" (`verify-totp`). Opening the page calls `POST /totp/setup`
- Messages seen: "Your profile is successfully updated!" (Update Profile; `PUT /users/<id>` → 200), "Your current password does not matches with the password." (Change Password with empty fields, and with a wrong current password)
- Screenshots: `account-profile.png`, `profile-updated.png`, `profile-change-password-empty.png`, `profile-change-password-mismatch.png`

## Page: Favorites (`/account/favorites`)

- Roles: customer
- Lists favourite products (name, description, image) with a delete button (`delete`). Empty state shows only the heading "Favorites"
- API facts: `POST /favorites` → 201; the same product twice → 409 "Duplicate Entry"; `DELETE /favorites/<id>` → 204; all need a token (401 "Unauthorized" without)
- Screenshots: `account-favorites-empty.png`, `account-favorites-one.png`, `account-favorites-after-delete.png`

## Page: Invoices (`/account/invoices`) and invoice details

- Roles: customer
- List columns: Invoice Number, Billing Address, Invoice Date, Total, and a "Details" link. Row seen: "INV-2026000009", "Evangeline Lock", "2026-12-26 11:14:21", "$14.15"
- Details (read-only): Invoice Number, Invoice Date, Total ("$ 14.15"), Street, Postal code, City, State, Country, Payment Method ("Cash on Delivery"); lines table: Quantity, Product, Price, Total; "Download PDF" (`download-invoice`) was disabled
- API calls seen: `GET /invoices?page=1` (15 per page), `GET /invoices/<id>`, `GET /invoices/<number>/download-pdf-status` → 400
- API facts: a customer sees only their own invoices (0 before the order, 1 after); an admin sees all invoices
- Screenshots: `account-invoices.png`, `account-invoices-one.png`, `account-invoice-detail.png`

## Page: Messages (`/account/messages`)

- Roles: customer
- Lists the customer's contact messages; empty state shows only the heading "Messages"
- Screenshot: `account-messages.png`

## Page: Contact (`/contact`)

- Roles: all
- Guest fields: First name (`first-name`), Last name (`last-name`), Email address (`email`), Subject (`subject`: Customer service, Webmaster, Return, Payments, Warranty, Status of my order), Message * (`message`), Attachment (`attachment`, file). Action: Send (`contact-submit`)
- Signed-in customer: only Subject, Message and Attachment are shown
- Messages seen: "First name is required", "Last name is required", "Email is required", "Subject is required", "Message is required" (empty submit); "Message must be minimal 50 characters" (9-character message)
- API facts (`POST /messages`): empty body → 422 "The subject field is required.", "The message field is required." Difference seen: a 49-character message sent straight to the API is accepted (200, status "NEW"), so the 50-character minimum exists only in the UI
- Screenshots: `contact.png`, `contact-empty-submit.png`, `contact-message-too-short.png`, `contact-signed-in.png`

## Admin: Dashboard (`/admin/dashboard`)

- Roles: admin. A guest and a customer are redirected to `/auth/login`
- Shows a sales chart and a table of latest orders: Invoice Number, Billing Address, Invoice Date, Status, Total, Edit
- API calls seen: `GET /reports/total-sales-of-years?years=5`, `GET /invoices?page=1&in=status,AWAITING_FULFILLMENT`
- API facts: a customer token gets 403 "Forbidden" on `GET /users` and `GET /reports/total-sales-of-years`
- Screenshots: `admin-dashboard.png`, `admin-as-guest-redirect.png`, `admin-as-customer-redirect.png`

## Admin: Brands, Categories, Products

- Roles: admin
- Brands (`/admin/brands`): columns Id, Name, Slug; search, "Add Brand", Edit and Delete per row. Add form: Name, Slug, Save. Empty submit: "Name is required", "Slug is required"
- Categories (`/admin/categories`): columns Id, Parent_id, Name, Slug; 19 rows. Add form: Parent Id (select), Name, Slug
- Products (`/admin/products`): columns Id, Name, Stock, Price; 9 per page, 6 pages. Add form: Name, Description, Stock, Price, Location offer, Item for rent, CO₂ Rating (None, A to E), Brand, Category, Image
- Screenshots: `admin-brands.png`, `admin-brand-add.png`, `admin-brand-add-empty-submit.png`, `admin-categories.png`, `admin-category-add.png`, `admin-products.png`, `admin-product-add.png`

## Admin: Orders (`/admin/orders`) and order details

- Roles: admin
- List columns: Invoice Number, Billing Address, Invoice Date, Status, Total, Edit; 15 per page; search box
- Details: invoice data and lines, plus Status (`order-status`): AWAITING_FULFILLMENT, ON_HOLD, AWAITING_SHIPMENT, SHIPPED, COMPLETED and "Update status" (`update-status-submit`). A new order starts as AWAITING_FULFILLMENT
- Cosmetic issue seen: the invoice date field is labelled "Invoice Number"
- Screenshots: `admin-orders.png`, `admin-order-detail.png`

## Admin: Users, Messages, Settings, Reports

- Roles: admin
- Users (`/admin/users`): columns Id, Name, Email; search, "Add User", Edit, Delete; 15 per page. Add form: First Name, Last Name, Date of birth, Street, Postal code, City, State, Country, Phone, Email, Enabled, Failed login attempts, Password (shown as plain text)
- Messages (`/admin/messages`): columns Name, Subject, Status, Date, Details. A message sent by a guest appears with status NEW
- Settings (`/admin/settings`): Payment endpoint, "Retrieve geolocation", "Display CO₂ sustainability features", "Display eco-friendly badge", Save, "Clear storage"
- Reports: Statistics (top categories, top products, customers by country, sales by country) and "Average sales per month" with a year select
- API facts: an admin can delete a user (`DELETE /users/<id>` → 204); the `GET /users/me` answer for an admin includes `role`, `enabled` and `failed_login_attempts`, for a customer it does not
- Screenshots: `admin-users.png`, `admin-user-add.png`, `admin-messages.png`, `admin-settings.png`, `admin-report-statistics.png`, `admin-report-sales-per-month.png`

---

## API behaviour seen across endpoints

| Topic | What was seen | Evidence |
| ----- | ----- | ----- |
| Token lifetime | `expires_in` is 300 seconds | `api-probe-run2.txt` |
| Refresh | `GET /users/refresh` returns a new token; the token used before the refresh then gets 401 | `api-probe-run2.txt` |
| Logout | `GET /users/logout` → 200 "Successfully logged out"; the same token then gets 401 | `api-probe-run2.txt` |
| No token | 401 `{"message":"Unauthorized"}` on protected endpoints | `api-probe-run2.txt` |
| Wrong role | 403 `{"message":"Forbidden"}` for a customer on admin endpoints | `api-probe-run2.txt` |
| Other user's record | `GET /users/<admin id>` with a customer token → 404 `{"error":"You are not authorized to view this user."}` | `api-probe-run2.txt` |
| Unknown ID | 404 `{"message":"Requested item not found"}` | `api-probe-run1.txt` |
| Wrong method | 405 `{"message":"Method is not allowed for the requested route"}` | `api-probe-run1.txt` |
| Validation | 422; two body shapes exist: `{"field":["text"]}` (register, messages) and `{"message":"...","errors":{...}}` (carts, payment) | `api-probe-run1.txt` |
| IDs | 26-character ULIDs | all |
| Response time | 520 ms to 2 240 ms per call from this network (single calls, not a load test) | `api-probe-run2.txt` |
| Database | The admin record's `created_at` was 2026-12-26 11:00:17, 75 seconds before this account was registered: the shared database had just been reset | `api-probe-run1.txt` |

## Differences between UI, API and spec seen while exploring

These go to the SRS open questions and are checked again in task A7.

| # | Difference | Kind |
| - | ----- | ----- |
| D1 | Register page: help text says 8 characters, validation message says "Password must be minimal 6 characters long.", API enforces 8 | Possible defect |
| D2 | `POST /users/register` accepts an email without "@" (201) | Possible defect |
| D3 | Contact: UI needs 50 characters, API accepts 49 | Possible defect |
| D4 | `POST /payment/check` with an empty body returns 200 "Payment was successful" | Possible defect |
| D5 | Forgot password tells a guest whether an email is registered ("The selected email is invalid.") | Possible defect (security) |
| D6 | A customer reading another user gets 404 with an authorisation message, where 403 is expected | SRS gap or defect |
| D7 | Checkout billing: postcode lookup replaces the saved profile address with unrelated data | Possible defect |
| D8 | Empty cart page shows no message | SRS gap |
| D9 | Unknown URL redirects to home with no "not found" page | SRS gap |
| D10 | The brief's spec URL `/docs/api-docs.json` returns 404; the spec is at `/docs` | Documentation |
| D11 | The UI lists products with HTTP method `QUERY`, and sends `"page":"0"` for the first page while the API answers `current_page: 1` | SRS gap |
| D12 | Long session: `GET /users/refresh` → 500 and `POST /invoices` → 422 | To verify |
| D13 | Admin order details: the date field is labelled "Invoice Number" | Possible defect (cosmetic) |
| D14 | Profile: Change Password with empty fields shows "Your current password does not matches with the password." (no required-field messages, grammar error) | Possible defect |
