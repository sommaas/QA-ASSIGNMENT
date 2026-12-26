# BUG-06 — Checkout step 3: with all address fields filled the button to continue stays disabled when the city has fewer than 6 characters (for example "Dhaka"), and no message is shown

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-06 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-CHK-03 |
| Severity | Major |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

Checkout step 3: with all address fields filled the button to continue stays disabled when the city has fewer than 6 characters (for example "Dhaka"), and no message is shown

## SRS ID

FR-CHK-03

## Severity

Major — a customer whose city name has 5 characters or fewer ("Dhaka", "Paris") cannot pass step 3 and cannot place an order; the page gives no reason. The only way through is to type a different, longer city name.

## Environment

| Item | Value |
| ----- | ----- |
| UI under test (buggy version) | https://with-bugs.practicesoftwaretesting.com |
| Reference UI (normal version) | https://practicesoftwaretesting.com |
| Browser | Chromium (Playwright 1.66, headless, window 1280 × 900 pixels) |
| Date | 2026-12-26 |

## Preconditions

- A throwaway customer registered on the buggy version with: first name "Qa", last name "Tester", address "Test Street 1", city "Dhaka", state "Dhaka", country "BD", postcode "1207", a unique `@example.com` email and a password that meets the password rules (kept only in the test run, not written here).
- The customer is signed in. (The test run put the customer's token into the browser storage key `auth-token`; one more run signed in with the login form at step 2 and gave the same result.)
- The product "Pliers" ($12.01) is in stock.

## Steps to reproduce

1. Open https://with-bugs.practicesoftwaretesting.com/#/product/2 ("Pliers") and click "Add to cart".
2. Click the cart icon in the header, then click "Proceed to checkout" at step 1.
3. At step 2 ("Hello Qa Tester, you are already logged in. You can proceed to checkout.") click "Proceed to checkout".
4. Step 3 opens with the profile data: address "Test Street 1", city "Dhaka", state "Dhaka", country "BD"; the postcode field shows "missing value".
5. Type 1207 in the postcode field and leave the field. All 5 fields of the form are now filled.
6. Look at the green button under the form.
7. Replace the city with "Paris" (5 characters), then with "Dhakaa" (6 characters), then with "London" (6 characters), then with "Dhaka" again; look at the button each time.

## Expected result

FR-CHK-03: ""Proceed to checkout" at step 3 is disabled while any of Postal code, House number, Street, City or State is empty, and enabled when all 6 fields are filled."

With every field of the address form filled (city "Dhaka"), the "Proceed to checkout" button is enabled and step 4 can be opened.

## Actual result on the buggy version

- After step 5 the button is disabled although every field is filled. No message is shown: under the city field there is only an empty pink box.
- City "Paris" (5 characters): disabled. City "12345" (5 characters): disabled.
- City "Dhakaa", "London" and "123456" (6 characters each): enabled.
- City "Dhaka" again: disabled. The button depends only on the length of the city: 5 characters or fewer are refused, 6 or more are accepted.
- Reproduced in 3 runs out of 3 with 3 different throwaway customers.

Seen in the same screenshot but not part of this report: the button has no text (the normal version shows "Proceed to checkout"), the heading reads "Blliling Adress", the buggy form has no house number field, and the postcode field opens with "missing value" although the customer registered with postcode "1207".

## Result of the same steps on the normal version

On https://practicesoftwaretesting.com with a throwaway customer and "Pliers" in the cart: step 3 opens with empty fields and "Proceed to checkout" disabled. After choosing country "BD" and typing postal code 1207 and house number 1, the form fills street "Evangeline Lock", city "South Claudineton" and state "New Hampshire", and "Proceed to checkout" is enabled. With the city replaced by "Dhaka" (5 characters), then "Paris", then "London", then "Dhaka" again, the button is enabled every time and no message is shown. The normal version meets FR-CHK-03: all 6 fields filled → enabled. (No order was placed on the normal version.)

## Evidence

`docs/defects/evidence/BUG-06.png` — buggy checkout step 3 with address "Test Street 1", city "Dhaka", state "Dhaka", country "BD", postcode "1207": the button under the form is disabled and has no text; the box under the city field is empty.
