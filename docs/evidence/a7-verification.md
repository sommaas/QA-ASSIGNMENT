# Toolshop — verification of the open SRS items (task A7) v1.0

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | 70 items checked in the live app; 31 new differences (D21 to D51) classified; input for SRS v1.2 | Task A7, `docs/prompts/07-verify.md` |

## 1. How the items were checked

| Item | Value |
| ----- | ----- |
| Date | 2026-12-26, 11:42 to 11:58 UTC |
| Target | Normal version only: https://practicesoftwaretesting.com and https://api.practicesoftwaretesting.com |
| Browser | Chromium 161 through Playwright, 1366 × 900 |
| Network evidence | The scripts print what the DevTools Network tab shows: method, path, status, request body, response body. Lines start with `[net …]` in the browser outputs |
| Screenshots | `docs/evidence/screens/a7-*.png` (34 files) |
| Accounts | The project's own customer account, the public demo admin (to remove what the scripts created, and for admin-only steps on the scripts' own records), and throwaway users with `@example.com` addresses |
| Secrets | No password, token or account email is in any output file (checked with a search after each run) |

| Evidence file | Made by | Content |
| ----- | ----- | ----- |
| `verify-api-output.txt` | `tools/verify-api.js` | API run 1: registration, lock, forgot password, password change, cart, orders, isolation, payment, catalog writes, search, filters, HTTP, timing, token lifetime |
| `verify-api-output-2.txt` | `tools/verify-api-2.js` | API run 2: follow-up questions raised by run 1 |
| `verify-api-output-3.txt` | `tools/verify-api-3.js` | API run 3: `QUERY` method through the Playwright client, token rotation |
| `verify-api-output-4.txt` | `tools/verify-api-4.js` | API run 4: order validation with an accepted address, invoice PDF isolation |
| `verify-ui-output.txt` | `tools/verify-ui.js` | Browser run: redirects, catalog, cart, checkout, account, contact, seams, admin, idle session |
| `verify-ui-output-2.txt` | `tools/verify-ui-2.js` | Browser follow-up: paging, quantity field, registration form, invoice states |
| `verify-invoices-after.txt` | one-off listing | The project account's 11 invoices after all runs |

**Classes used** (drafted by the AI; to be confirmed by me):

| Class | Meaning | What happens in SRS v1.2 |
| ----- | ----- | ----- |
| Confirmed | The app does what the SRS assumed | The `[verify]` tag is removed |
| SRS gap | The SRS said nothing, or its assumption had no source and the app does something else that breaks no stated rule | The requirement is rewritten to the observed behaviour |
| Possible defect | The app breaks a rule stated by the API spec, by the app's own text, or by a security or data-integrity requirement | The requirement keeps the expected behaviour and names the difference; a test for it is expected to fail until the app is fixed |
| Not checked | Checking it would change shared data or needs something not available | The `[verify]` tag stays, with the reason |

## 2. Results

### 2.1 Registration and login

| # | Question | SRS ID | What was done | Result | Evidence | Class |
| - | ----- | ----- | ----- | ----- | ----- | ----- |
| V01 | Q1 | FR-AUTH-01 | Registered a throwaway user through the form (country BD, postal code 1207) | `POST /users/register` → 201; the browser goes to `/auth/login`; no message; no token stored; the new account then logs in | `verify-ui-output-2.txt`, `a7-after-registration.png` | SRS gap (D49) |
| V02 | Q2 | FR-AUTH-05 | Registered with a date of birth exactly 18 years ago, and 18 years and 1 day ago | Exactly 18 years → 422 "Customer must be 18 years old."; 18 years and 1 day → 201 | run 1 Q2, run 2 F1 | Possible defect (D22) |
| V03 | Q2 | FR-AUTH-05 | Registered with ages 75, 76, 77, 79, 80, 85, 90, 95, 100 years | 75 to 90 years → 201; 95 and 100 years → 422 "Customer must be younger than 75 years old." | run 1 Q2, run 2 F1 | Possible defect (D21) |
| V04 | Q27 | FR-AUTH-05, API-03 | Registered with only first name, last name, email, password | 201; the age rule is not applied | run 1 Q27 | Possible defect (D23) |
| V05 | Q28 | FR-AUTH-03 | 5 passwords, each missing one rule; one of exactly 8 characters | No digit → 422 "The password field must contain at least one number."; no lowercase → 422 "The password field must contain at least one uppercase and one lowercase letter."; 7 characters → 422; 8 characters with all 4 classes → 201 | run 1 Q28 | Confirmed |
| V06 | Q29 | FR-AUTH-03 | Typed a 7-character password in the form | "Password must be minimal 6 characters long." | `verify-ui-output.txt` (register) | Possible defect (D1) |
| V07 | Q3 | FR-AUTH-07 | Registered 4 malformed emails through the API (no "@", "@@", a space, no domain) | All 4 → 201. The form itself shows "Email format is invalid" | run 1 Q3, `verify-ui-output-2.txt` | Possible defect (D2) |
| V08 | Q4 | FR-AUTH-11 | 6 wrong passwords on a throwaway user, then the correct one; a second user with wrong, wrong, correct | Attempts 1 to 3 → 401 and the counter rises to 3; attempt 4 and later, and the correct password → 423 `{"error":"Account locked, too many failed attempts. Please contact the administrator."}`. A successful login sets the counter to 0. An admin `PATCH` of `failed_login_attempts` to 0 unlocks | run 1 Q4, run 2 F2 | Confirmed |
| V09 | Q35 | FR-AUTH-16 | Admin set `enabled` to false on a throwaway user; the user logged in | 403 `{"error":"Account disabled"}` | run 1 Q35 | Confirmed |
| V10 | Q5 | FR-AUTH-13, NFR-07 | Forgot password for a throwaway user and for an unknown address | Registered → 200 `{"success":true}` and the old password no longer logs in (401). Unknown → 422 "The selected email is invalid." | run 1 Q5 | Possible defect (D15, D5) |
| V11 | Q39 | FR-AUTH-14 | A guest opened 5 account pages and 4 admin pages | All 9 end on `/auth/login` | `verify-ui-output.txt` (guest-redirects) | Confirmed |
| V12 | Q21 | API-06, NFR-05 | One token used at 0, 290 and 310 seconds; then refresh | 0 s → 200; 290 s → 200; 310 s → 401; `GET /users/refresh` with that expired token → 200 and a new token | run 1 Q21 | Confirmed |
| V13 | Q21 | API-06, API-18 | Refresh with the old token after a refresh, with no token, with a malformed token | Old token → 401 `{"message":"Token is not valid"}`; no token → 500 "Server Error"; malformed token → 500 "Server Error" | run 3 G2 | Possible defect (D24) |
| V14 | Q37 | FR-AUTH-17 | Logged in, put 1 item in the cart, left `/checkout` idle for 320 seconds, then finished the checkout | No request is made while idle. Steps 2 to 4 still work. `POST /invoices` → 401. The page stays on step 4 showing "Payment was successful"; no error is shown; the cart is kept; no invoice is made. On the next page load the app calls `GET /users/refresh` (200) and the session continues | `verify-ui-output.txt` (token-expiry), `a7-expiry-after-confirm.png` | Possible defect (D50) |
| V15 | — | FR-AUTH-12, IF-21 | Signed out in the browser | `localStorage` no longer has `auth-token`; `/account` ends on `/auth/login` | `verify-ui-output.txt` (account) | Confirmed |
| V16 | Q16 | FR-ACC-05 | Changed the password of a throwaway user: wrong current, differing confirmation, weak, empty, valid | Wrong current → 400 `{"success":false,"message":"Your current password does not matches with the password."}`; confirmation differs → 422 "The new password field confirmation does not match."; weak → 422; valid → 200 `{"success":true}`; old password → 401, new → 200 | run 1 Q16 | Confirmed |
| V17 | Q47 | FR-ACC-04 | Change password with an empty body | 400 with the "current password" message (no required-field message) | run 1 Q16 | Possible defect (D14) |
| V18 | — | FR-ACC-05 | Used a token issued before the password change | Still 200 on `GET /users/me` | run 1 Q16 | SRS gap (D26) |

### 2.2 Catalog and product details

| # | Question | SRS ID | What was done | Result | Evidence | Class |
| - | ----- | ----- | ----- | ----- | ----- | ----- |
| V19 | Q6 | FR-CAT-02 | Opened page 1 and the last page | « is disabled on page 1; » is disabled on the last page; the last page request is `{"page":"6",…}` | `verify-ui-output-2.txt`, `a7-pagination-first-page.png`, `a7-pagination-last-page.png` | Confirmed |
| V20 | Q30 | FR-CAT-03, API-09 | 20 search terms through the API | Letter case is ignored. "hammer", "hamm", "hamme" → 7 products, "Sledgehammer" is not among them; "ham" and "mer" → 8 products with "Sledgehammer"; "sledge" → 1; "edge" → 0; "steel" (a word of a description) → 0; no `q` → 200 with 0 products | run 1 Q30, run 2 F11 | Possible defect (D18) |
| V21 | Q7 | FR-CAT-08 | Ticked "Hand Tools" in the UI; sent `by_category=<parent id>` to the API | UI: all 7 sub-category boxes become ticked and the request carries the 8 IDs; 26 products. API with the parent ID alone → 0 products | `verify-ui-output.txt` (catalog), run 1 Q7, `a7-filter-parent-category.png` | SRS gap (D27) |
| V22 | Q31 | FR-CAT-10 | `between=price,48.41,48.41` for a product priced 48.41 | 1 product, that product: both limits are inclusive | run 1 Q31 | Confirmed |
| V23 | Q32 | FR-CAT-06, FR-CAT-07 | Read all 6 pages sorted by name and by price | Name order equals a case-insensitive A to Z sort over 51 products with no repeated ID; price order never decreases | run 1 Q32 | Confirmed |
| V24 | Q33 | FR-CAT-16 | Selected 2 products, "Compare Now", "Clear All" | Bar text "2 product(s) selected"; "Compare Now" opens `/comparison` with the heading "Product Comparison" and both products; "Clear All" removes the bar | `verify-ui-output.txt` (catalog), `a7-compare-bar.png`, `a7-compare-page.png` | Confirmed |
| V25 | — | API-09 | `sort=name,sideways`, `page=abc`, `page=0` | All → 200 with the first page of the default list | run 1 Q7 block | SRS gap (D28) |
| V26 | Q8 | FR-PROD-02 | Product page: − at 1, + at 99, typed 100, 0, −1, 1.5 | − at 1 → stays 1; + at 99 → stays 99; 100 → 99; 0, −1, 1.5 → 1 | `verify-ui-output-2.txt` (quantity) | Confirmed |
| V27 | Q9 | FR-PROD-07 | Opened `/product/does-not-exist` | The URL stays; the page shows only the heading "Related products"; no message | `verify-ui-output.txt` (guest-redirects), `a7-unknown-product.png` | Possible defect (D29) |
| V28 | — | FR-PROD-03 | Read `/products/{id}/related` | 4 products, all of the same category, the product itself not among them | run 1 Q7 block | Confirmed |

### 2.3 Cart and checkout

| # | Question | SRS ID | What was done | Result | Evidence | Class |
| - | ----- | ----- | ----- | ----- | ----- | ----- |
| V29 | Q40 | FR-CART-01 | Added 99 of one product and 1 of another | Badge shows "100": the sum of quantities | `verify-ui-output.txt` (quantity-and-cart), `a7-cart-two-lines.png` | Confirmed |
| V30 | Q8 | FR-CART-05 | Cart page: typed 100, 0, −1 | 100 → field shows 99 and "You can order at most 99 of this product."; 0 and −1 → field shows 1, "Product quantity updated." and the stored quantity becomes 1 | `verify-ui-output.txt`, `a7-cart-quantity-typed.png` | SRS gap (D32) |
| V31 | Q38 | API-12 | Quantities through the API | `PUT` and `POST` with 100 → 422 "The quantity field must not be greater than 99."; 1.5 and text → 422 "The quantity field must be an integer."; but `POST` 99 and then `POST` 1 of the same product → 200 and quantity 100 is stored | run 1 Q8, run 2 F9 | Possible defect (D30) |
| V32 | Q38 | API-12, FR-PROD-04 | Added an out-of-stock product through the API | 200 `{"result":"item added or updated"}` | run 1 Q8 | Possible defect (D31) |
| V33 | — | API-12 | `POST /carts/does-not-exist` | 404 `{"message":"Cart not found"}` | run 1 Q8 | Confirmed (text differs from other 404 answers, D17) |
| V34 | Q11 | FR-CART-08 | Removed every line; also opened `/checkout` with a deleted cart ID in `sessionStorage` | Only the 4 step circles are shown: no text, no button | `a7-cart-emptied.png`, `a7-seam-stale-cart.png` | SRS gap (D8) |
| V35 | Q10 | FR-CHK-01 | Guest with 1 item logged in at step 2 | The URL stays `/checkout`, the cart ID and the badge are unchanged, and the flow continues with "Proceed to checkout" | `verify-ui-output.txt` (checkout), `a7-checkout-after-login-at-step-2.png` | Confirmed |
| V36 | Q12 | FR-CHK-03 | Emptied postal code, house number, street, city and state in turn | "Proceed to checkout" is disabled each time and enabled when all are filled | `verify-ui-output.txt` (checkout) | Confirmed |
| V37 | Q13 | FR-CHK-04 | Read the billing form when step 3 opens, and after the house number is entered | Opens with the profile values (BD, 1207, "Test Street 1", "Dhaka", "Dhaka") and an empty house number; after a house number is entered, street, city and state are replaced by the postcode lookup answer | `a7-checkout-billing-prefill.png`, `verify-ui-output.txt` | Confirmed, with SRS gap D33 |
| V38 | Q42 | API-13, FR-CHK-03 | `POST /invoices` with 6 different addresses | Real addresses (Dhaka BD, Amsterdam NL, New York US) → 422 "The billing_country does not match the entered address. The city does not belong to the selected country." Only the city and state that `GET /postcode-lookup` returns for the country and postal code are accepted; the street is free. The lookup gives the same answer for the same input | run 2 F3 | SRS gap (D33) |
| V39 | Q42 | API-13 | Left out one field at a time | No token → 401. No `billing_street`, `billing_city`, `billing_country`, `payment_method`, `cart_id` or `payment_details` → 422 with "The <field> field is required." (payment details: "must be present"). Method "bitcoin" → 422 "The selected payment method is invalid." **No `billing_postal_code` → 201. No `billing_state` → 201** | run 1 Q42, run 4 H1 | Possible defect (D34) |
| V40 | Q42 | API-13 | Ordered an empty cart | 201; invoice with 0 lines and total 0 | run 4 H1, `verify-invoices-after.txt` | Possible defect (D35) |
| V41 | Q42 | API-13, NFR-12 | Ordered with an unknown cart ID; ordered by credit card with empty details | Unknown cart → 404, but an invoice with no total, no lines and no payment exists afterwards. Credit card with empty details → 500 "Something went wrong", but an invoice with 1 line and no payment exists afterwards | run 4 H1, `verify-invoices-after.txt` (INV-2026000019, INV-2026000022) | Possible defect (D36) |
| V42 | Q15, Q42 | FR-CHK-09, FR-CHK-11, API-13 | Ordered the same cart twice through the API; clicked "Confirm" twice (36 ms apart) in the UI | API: 201 twice, 2 invoices; the cart still has its item after an order. UI: 2 `POST /invoices` → 201 and 201, 2 invoices. The UI then deletes the cart (`DELETE /carts/{id}` → 204), the badge disappears and `/checkout` has 0 lines | run 2 F3, `verify-ui-output.txt` (checkout), `a7-order-confirmed.png` | Possible defect (D37); FR-CHK-11 Confirmed |
| V43 | Q14 | FR-CHK-06, FR-CHK-07 | Credit Card in the UI with empty and wrong values | With empty fields the button is enabled. Messages: "Invalid card number format.", "Invalid date format. Use MM/YYYY.", "Expiration date must be in the future.", "CVV must be 3 or 4 digits."; a holder name with a digit disables the button with no message | `a7-payment-credit-card-empty.png`, `a7-payment-credit-card-invalid.png` | Confirmed; Possible defect (D39) for the enabled button |
| V44 | Q23 | API-19 | 35 payment checks through the API | Card number must be `dddd-dddd-dddd-dddd`; expiry `MM/YYYY` after today; CVV 3 or 4 digits; holder letters and spaces. Bank name letters and spaces; account number digits. Gift card number 16 letters or digits, code 4 letters or digits. **Empty body → 200; method "bitcoin" → 200; installments 0, 1, 7, 13 → 200** | run 1 Q23, run 2 F10 | Confirmed for formats; Possible defect (D4, D38) |
| V45 | — | FR-CHK-08 | Checked a credit card, then switched to Cash on Delivery | The button stays "Confirm" and the order is placed with cash on delivery without a new check | `verify-ui-output.txt` (checkout) | Possible defect (D39) |
| V46 | Q43 | API-21 | Guest checkout | With an accepted address → 201, `user_id` null; without `guest_email` → 422 "The guest email field is required."; the invoice is not in any customer list seen and `GET /invoices/{id}` → 401 for a guest and 404 for a customer | run 2 F8 | Confirmed |
| V47 | Q17 | FR-ACC-09, FR-ADM-05 | Watched 11 own invoices for 14 minutes | A new invoice has status AWAITING_FULFILLMENT and PDF status 400 `{"status":"NOT_INITIATED"}`, then 200 `{"status":"INITIATED"}`, then `{"status":"COMPLETED"}`. "Download PDF" was still disabled 60 seconds after the order and the PDF was ready within 6 minutes. In the same period the order status changed by itself to AWAITING_SHIPMENT | `verify-ui-output.txt` (checkout), `verify-ui-output-2.txt`, `verify-invoices-after.txt` | SRS gap (D48) |

### 2.4 Account, contact, administration

| # | Question | SRS ID | What was done | Result | Evidence | Class |
| - | ----- | ----- | ----- | ----- | ----- | ----- |
| V48 | Q45 | FR-ACC-03, API-15 | Updated a throwaway user's profile | Without `password` → 200 `{"success":true}`; empty first name → 422 "The first name field is required."; 41 characters → 422; last name 21 → 422; phone 25 → 422; no token → 401. **Another account's email → 403 with the raw database error** ("SQLSTATE[23000] … Host: 127.0.0.1 … Database: toolshop … update `users` set …") instead of 409 | run 1 Q45 | Confirmed; Possible defect (D25) |
| V49 | Q22 | API-15 | A second customer read, updated and deleted a victim throwaway user | `GET` → 404 `{"error":"You are not authorized to view this user."}`; `PUT` and `PATCH` → 403 `{"error":"You can only update your own data."}`; `DELETE` → 403 "Forbidden"; the victim is unchanged. `PATCH` of the caller's own `role` to "admin" → 200 but `GET /users` still → 403 | run 1 Q22, run 2 F5 | Confirmed |
| V50 | Q22 | API-14 | A second customer and a guest read my invoice | Customer → 404 "Requested item not found"; guest → 401; `PATCH /invoices/{id}` → 404; the customer's own list has 0 rows | run 2 F4 | Confirmed |
| V51 | Q22 | API-14, NFR-06 | A second customer downloaded my invoice PDF by its number | **200, `application/pdf`, 11 381 bytes: the same file the owner gets.** The PDF status call also answers for any caller. A guest → 401 | run 4 H2 | Possible defect (D41) |
| V52 | Q44 | API-22, NFR-06 | A second customer, a guest and I (customer token) changed my order's status | **Second customer → 200 and the status changed to ON_HOLD; my own customer token → 200 and COMPLETED**; guest → 401. Admin: status outside the list → 422 "The selected status is invalid."; message of 4 or 51 characters → 422 "The status message field must be between 5 and 50 characters." | run 2 F4 | Possible defect (D40) |
| V53 | Q22 | API-16, NFR-06 | A second customer read and deleted a victim's favourite | **`GET /favorites/{id}` → 200 with the favourite**; `DELETE` → 204, but the favourite still exists. Duplicate → 409; unknown product → 422 "The selected product id is invalid." | run 1 Q22 | Possible defect (D42) |
| V54 | Q22, Q44 | API-17, API-22, NFR-06 | A second customer read, changed and answered my message | `GET /messages/{id}` → 200 `[]`; the list has 0 rows; guest → 401. **`PUT /messages/{id}/status` → 200 and the status changed to IN_PROGRESS; `POST /messages/{id}/reply` → 201 and the reply is stored** | run 1 Q19 block, run 2 F6 | Possible defect (D43) |
| V55 | Q18 | FR-ACC-10 | Opened My messages and one message | Columns: Subject, Message, Status, Date, and a "Details" link. The details page has a "Replies" section with a Message field and a "Reply" button | `a7-account-messages.png`, `a7-account-message-detail.png` | Confirmed |
| V56 | Q19 | FR-CON-01, FR-CON-03, API-17 | Contact form as a signed-in customer: 49, 251 and 52 characters; API: 251 characters, subject of 121 characters, guest without email | UI 49 → "Message must be minimal 50 characters"; UI 52 → "Thanks for your message! We will contact you shortly."; **UI 251 → nothing happens: no message, no request.** API 251 → 422 "The message field must not be greater than 250 characters."; subject 121 → 422; **guest without `email` → 200** | `a7-contact-251-characters.png`, `a7-contact-sent.png`, run 1 Q19 | Confirmed; Possible defect (D46, D45, D3) |
| V57 | Q34 | FR-CON-06 | Attached a non-empty `.txt`, a non-empty `.pdf`, an empty `.txt` | Hint: "Only files with the txt extension are allowed, and files must be 0kb." Non-empty file → "File should be empty."; empty `.txt` → sent, `POST /messages/{id}/attach-file` → 200 `{"success":true}` | `a7-contact-attachment-not-empty.png`, `verify-ui-output.txt` (account) | Confirmed |
| V58 | Q39 | FR-ADM-01 | A customer opened 3 admin pages | All end on `/auth/login`; the customer stays signed in | `verify-ui-output.txt` (account) | Confirmed |
| V59 | Q20 | FR-ADM-03 | Admin UI: added, renamed and deleted a brand made by the script | Add → "Brand saved!"; edit → "Brand saved!"; delete → "Brand deleted." and the row is gone. API: duplicate slug → 409 "A brand already exists with this slug." | `a7-admin-brand-saved.png`, `a7-admin-brand-edited.png`, `a7-admin-brand-deleted.png`, run 1 Q24 | Confirmed |
| V60 | Q20 | FR-ADM-05 | Admin UI: set my own order to SHIPPED | "Status updated!"; the value is still SHIPPED after a reload | `a7-admin-order-status-updated.png` | Confirmed |
| V61 | Q24 | API-20 | Deleted my own brand and category with no token, a customer token, the admin token | 401 `{"message":"Unauthorized"}`; 403 `{"message":"Forbidden"}`; 204. A user that has a message reply → 409 "Seems like this customer is used elsewhere." | run 1 Q24, run 2 F7 and Cleanup | Confirmed |
| V62 | Q44 | API-22 | Created and renamed a brand and a category **with no token** | **`POST /brands` → 201, `PUT /brands/{id}` → 200, `POST /categories` → 201, `PUT /categories/{id}` → 200.** Product writes with no token: empty body → 422, unknown ID → 404 (not 401). Creating a product was not executed | run 1 Q24, run 2 F7 | Possible defect (D44) |

### 2.5 Non-functional items, test seams and the environment

| # | Question | SRS ID | What was done | Result | Evidence | Class |
| - | ----- | ----- | ----- | ----- | ----- | ----- |
| V63 | Q25 | NFR-01 | 30 `GET /products` requests, one at a time | Minimum 505 ms, median 541 ms, 95th percentile 701 ms, maximum 807 ms (from one client in Bangladesh, network time included) | run 1 NFR-01 | Confirmed: inside the 2 000 ms target |
| V64 | Q25 | NFR-03 | Requested the UI and the API over plain HTTP | **UI → 200 over HTTP, no redirect**; API → 301 to HTTPS; no `strict-transport-security` header on the API | run 1 Q25 | Possible defect (D47) |
| V65 | Q46 | NFR-15 | Opened `/this-page-does-not-exist` | Ends on `/` with no message | `verify-ui-output.txt` (guest-redirects) | SRS gap (D9) |
| V66 | — | IF-21, seam S4 | Put an API-made cart ID in `sessionStorage`; put an API-login token in `localStorage` | The cart page shows the item, quantity 3 and badge 3. `/account` opens signed in with no login form | `a7-seam-cart-injected.png`, `a7-seam-token-injected.png` | Confirmed |
| V67 | — | IF-06 | Sent `QUERY /products` with a JSON body through the Playwright API client | 200, same total (46) and first product as `GET` with the same filters | run 3 G1 | Confirmed |
| V68 | — | API-06 | Two logins of one account; refresh one; log one out | Both tokens work; a refresh or logout of one does not affect the other | run 3 G2 | Confirmed |
| V69 | Q26 | Section 2.2 | Read the admin record's `created_at` at 11:42 and 11:52 | Still 2026-12-26 11:00:17: no reset in 52 minutes. The schedule is not known | run 1 Setup | Not checked (cannot be seen from outside) |
| V70 | — | Section 2.2 | Counted products | 51 products and 6 UI pages (50 and 5 two hours earlier): a product named "QA Test Hammer Retry" made by another user of the demo is in the catalog | run 1 Q30, `a7-pagination-last-page.png` | Environment (D51) |

## 3. Items not checked, with the reason

| Item | SRS ID | Reason | What happens to it |
| ----- | ----- | ----- | ----- |
| Deleting a brand or category that still has products (409) | FR-ADM-03, API-20 | The only such records are the shared demo's own; a wrong answer would delete them for everyone | `[verify]` stays; not tested |
| Creating a product with no token | API-22 | A product would appear in the shared catalog; the brand and category results already show the pattern | `[verify]` stays; test with the admin token only |
| Admin UI: add product, add category, add user, reply to a message | FR-ADM-04, FR-ADM-07, FR-ADM-09, FR-ADM-10 | Not needed to answer a question about a P1 requirement; left to the automated tests | `[verify]` stays |
| Contact message of exactly 50 and exactly 250 characters | FR-CON-03 | Each attempt leaves a message that cannot be deleted; the two limits are tested once by the automated boundary tests | `[verify]` stays |
| Discounts, location offer, eco discount | Q41 | No product or cart with a discount was found | Open |
| Whether carts without an owner are intended | Q36 | A design question, not an observation | Open; kept as a risk |
| NFR-02 and NFR-14 time targets | NFR-02, NFR-14 | Targets are assumptions with no stakeholder; measured later by the tests | `[verify]` stays on the target |

## 4. Data left in the shared demo by these checks

All of it disappears at the next database reset.

| Record | Count | Why it could not be removed |
| ----- | ----- | ----- |
| Invoices of the project account | 10 new (INV-2026000012 to INV-2026000017 and INV-2026000019 to INV-2026000022) | No delete endpoint for invoices |
| Guest invoice | 1 (INV-2026000018) | Same |
| Contact messages | 4 (1 guest, 3 of the project account) and 2 replies | No delete endpoint for messages |
| Throwaway user "Verify Probeiso2" | 1 | `DELETE` → 409: it wrote a reply to a message |

Removed again: 28 throwaway users, 2 brands, 1 category, all carts.

## 5. What this changes for the test design

| Finding | Consequence |
| ----- | ----- |
| The API accepts an order only with the city and state of the postcode lookup (V38) | The order builder calls `GET /postcode-lookup` first and uses its answer |
| A token lives 300 seconds; a refresh invalidates the old token; two logins are independent (V12, V13, V68) | Each worker logs in for itself through the API; no token is shared between workers; no test runs longer than 300 seconds |
| A token and a cart ID can be placed in browser storage (V66) | UI tests start signed in and with a filled cart without clicking through the UI |
| Order status and PDF state change by themselves within minutes (V47) | Tests assert the status only right after the order; the PDF download is not part of the P1 suite |
| Other users add products (V70) | No test asserts a fixed product count or a fixed page count |
| 3 failed logins lock an account; a success resets the counter (V08) | Negative login tests use a throwaway user or a non-existent email, never the project account |
| Forgot password really changes the password (V10) | It is tested only with a throwaway user |
