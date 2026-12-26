# Toolshop — Defect summary v1.1

| Item | Value |
| ----- | ----- |
| Version | 1.1 |
| Date | 2026-12-26 |
| Task | B9 of the brief: at least 5 real defects of the buggy version |
| Version under test | Buggy: https://with-bugs.practicesoftwaretesting.com and https://api-with-bugs.practicesoftwaretesting.com |
| Reference | Normal version and `docs/01-srs.md` v1.5 |

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | 16 defects reported | Task B9, `docs/prompts/19-defects.md` |
| 1.1 | 2026-12-27 | The 16 GitHub Issues are created and linked (section 2); open point 1 closed | Repository `sommaas/QA-ASSIGNMENT`, issues #1 to #16 |

## 1. How the defects were found

- 5 AI sub-agents explored 1 area each on the buggy version with small Playwright scripts: login and account, catalog and product, cart and checkout, contact and admin, REST API.
- A difference counts as a defect only when it was seen at least 2 times on the buggy version **and** the same steps on the normal version gave the result the requirement asks for. Each report states both results.
- The differences that the normal version also has are not in this list: they are the 36 possible defects of SRS section 7.1.
- The buggy version is an older build (hash routes such as `/#/checkout`, numeric IDs, no cart API, other register body). The automated suite of task B6 is written for the normal version and cannot run against it unchanged, so the evidence here is a screenshot (UI) or the request and both answers (API), not a Playwright trace.
- The severities are a draft of the AI. Each issue carries the drafted severity as a label; I confirm or change each one (open point 2), and a changed severity is changed on the issue too.

## 2. Defects

Each defect has its own report in `docs/defects/` with preconditions, steps, expected result, actual result, the result on the normal version and the evidence. The reports are the text of the GitHub Issues; the issue links are in the last column of the table.

| ID | Title | SRS ID | Severity | Area | Report | Evidence | GitHub Issue |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| BUG-01 | `GET /invoices` without a token returns the invoices of all customers (200 instead of 401) | API-04 | Critical | API | `docs/defects/BUG-01.md` | `docs/defects/evidence/BUG-01.txt` | [#1](https://github.com/sommaas/QA-ASSIGNMENT/issues/1) |
| BUG-02 | `GET /users` with a customer token returns the list of all users with their `email` and `password` fields (200 instead of 403) | API-05 | Critical | API | `docs/defects/BUG-02.md` | `docs/defects/evidence/BUG-02.txt` | [#2](https://github.com/sommaas/QA-ASSIGNMENT/issues/2) |
| BUG-03 | After a successful password change the customer cannot log in: the new password and the old password both get "Invalid email or password" | FR-ACC-05 | Critical | Login and account | `docs/defects/BUG-03.md` | `docs/defects/evidence/BUG-03.png` | [#3](https://github.com/sommaas/QA-ASSIGNMENT/issues/3) |
| BUG-04 | Cart: the remove button does not remove the line; no message, and the line, the total and the badge stay the same | FR-CART-06 | Major | Cart and checkout | `docs/defects/BUG-04.md` | `docs/defects/evidence/BUG-04.png` | [#4](https://github.com/sommaas/QA-ASSIGNMENT/issues/4) |
| BUG-05 | Adding the same product a second time replaces the quantity in the cart: 1 and then 2 gives quantity 2, not 3 | FR-CART-02 | Major | Cart and checkout | `docs/defects/BUG-05.md` | `docs/defects/evidence/BUG-05.png` | [#5](https://github.com/sommaas/QA-ASSIGNMENT/issues/5) |
| BUG-06 | Checkout step 3: with all address fields filled the button to continue stays disabled when the city has fewer than 6 characters (for example "Dhaka"), and no message is shown | FR-CHK-03 | Major | Cart and checkout | `docs/defects/BUG-06.md` | `docs/defects/evidence/BUG-06.png` | [#6](https://github.com/sommaas/QA-ASSIGNMENT/issues/6) |
| BUG-07 | Catalog: the price range slider does not limit the list; products below the minimum and above the maximum stay in the list, also with the default range 1 to 100 | FR-CAT-10 | Major | Catalog and product | `docs/defects/BUG-07.md` | `docs/defects/evidence/BUG-07.png` | [#7](https://github.com/sommaas/QA-ASSIGNMENT/issues/7) |
| BUG-08 | Catalog: the sort options give the reverse order; "Price (Low - High)" lists the most expensive product first and "Price (High - Low)" the cheapest first | FR-CAT-07 | Major | Catalog and product | `docs/defects/BUG-08.md` | `docs/defects/evidence/BUG-08.png` | [#8](https://github.com/sommaas/QA-ASSIGNMENT/issues/8) |
| BUG-09 | "Update Profile" does not save: the page shows "Resource not found" and the profile keeps the old values | FR-ACC-03 | Major | Login and account | `docs/defects/BUG-09.md` | `docs/defects/evidence/BUG-09.png` | [#9](https://github.com/sommaas/QA-ASSIGNMENT/issues/9) |
| BUG-10 | `POST /users/login` issues a token that is valid for 15600000 seconds (about 180 days) instead of 300 seconds | API-01 | Major | API | `docs/defects/BUG-10.md` | `docs/defects/evidence/BUG-10.txt` | [#10](https://github.com/sommaas/QA-ASSIGNMENT/issues/10) |
| BUG-11 | `POST /users/register` accepts a password with no uppercase letter, with no digit or with no symbol (201 instead of 422) | FR-AUTH-03 | Major | API | `docs/defects/BUG-11.md` | `docs/defects/evidence/BUG-11.txt` | [#11](https://github.com/sommaas/QA-ASSIGNMENT/issues/11) |
| BUG-12 | The contact form accepts an email address without "@" and shows the success text: the message is stored with an address that cannot receive a reply | FR-CON-01 | Major | Contact and admin | `docs/defects/BUG-12.md` | `docs/defects/evidence/BUG-12.png` | [#12](https://github.com/sommaas/QA-ASSIGNMENT/issues/12) |
| BUG-13 | An admin cannot save a change to a user whose postal code and phone hold only digits: "The postcode field must be a string. The phone field must be a string." | FR-ADM-10 | Major | Contact and admin | `docs/defects/BUG-13.md` | `docs/defects/evidence/BUG-13.png` | [#13](https://github.com/sommaas/QA-ASSIGNMENT/issues/13) |
| BUG-14 | Product details: the quantity buttons "+" and "−" do nothing; the quantity stays the same after each click | FR-PROD-02 | Minor | Catalog and product | `docs/defects/BUG-14.md` | `docs/defects/evidence/BUG-14.png` | [#14](https://github.com/sommaas/QA-ASSIGNMENT/issues/14) |
| BUG-15 | The contact form sends a message with an attachment that is not empty, and its hint names other file rules than the requirement | FR-CON-06 | Minor | Contact and admin | `docs/defects/BUG-15.md` | `docs/defects/evidence/BUG-15.png` | [#15](https://github.com/sommaas/QA-ASSIGNMENT/issues/15) |
| BUG-16 | After login the user menu shows "User Data not found" where the customer's first and last name must be | FR-AUTH-08 | Minor | Login and account | `docs/defects/BUG-16.md` | `docs/defects/evidence/BUG-16.png` | [#16](https://github.com/sommaas/QA-ASSIGNMENT/issues/16) |

## 3. Counts

| Severity | Defects |
| ----- | ----- |
| Critical | 3 |
| Major | 10 |
| Minor | 3 |
| Trivial | 0 |
| **Total** | **16** |

| Area | Defects | Requirements broken |
| ----- | ----- | ----- |
| API | 4 | API-04, API-05, API-01, FR-AUTH-03 |
| Login and account | 3 | FR-ACC-05, FR-ACC-03, FR-AUTH-08 |
| Cart and checkout | 3 | FR-CART-06, FR-CART-02, FR-CHK-03 |
| Catalog and product | 3 | FR-CAT-10, FR-CAT-07, FR-PROD-02 |
| Contact and admin | 3 | FR-CON-01, FR-ADM-10, FR-CON-06 |

## 4. Seen on the buggy version but not reported

These differences were seen during the hunt. They have no report, because the limit per area was reached or because they were seen only once. They are candidates for a next session.

| Area | Observation | Requirement |
| ----- | ----- | ----- |
| Cart | Every line total shows "$00.00"; the cart total is 1 cent lower than the sum of the lines | FR-CART-03 |
| Cart | "Add to cart" shows "Oeps, something went wrong." although the product is added | FR-CART-01 |
| Checkout | The payment list has a 6th option "Errror 304 - Missing Payment Gateway" | FR-CHK-05 |
| Login | The login form shows no field messages for empty or malformed input | FR-AUTH-10 |
| Registration | A duplicate email answers with the text "User already registered - Your password hint is: Name of your cat!" | FR-AUTH-06 |
| Profile | First name and last name are swapped on the profile page; City shows "City not found" | FR-ACC-02 |
| API | The answers of `POST /users/register` and `GET /users/me` contain a `password` field | NFR-04 |
| API | `GET /users/{other id}` with a customer token returns the other customer's record | API-15 |
| API | `GET /products/{unknown id}` answers 200 with product 1 | API-10 |
| Catalog | A search with no result does not show "There are no products found." | FR-CAT-04 |
| Admin | The statistics table "Customer By Country" has an empty first column and no amount | FR-ADM-08 |
| All pages | Spelling: "Contakt", "Sorth", "Serch", "Blliling Adress" | — |

## 5. Possible defects of the normal version

The normal version is the version the automated suite runs against. Its 36 possible defects are listed in `docs/01-srs.md` section 7.1 (D1 to D53). 7 automated tests are marked with one of them and fail as predicted in every run (see `docs/11-execution-report.md`): D2, D18, D40, D44, D52 and D53. They are not counted in the 16 defects above, because task B9 asks for defects of the buggy version.

## 6. Open points

| # | Point | Owner |
| - | ----- | ----- |
| 1 | Done on 2026-12-27: 16 issues, #1 to #16, each with the labels `bug` and `severity: critical`, `major` or `minor` (the drafted severity); the body is the report and links the evidence file (screenshots are shown in the issue) | Closed |
| 2 | Confirm or change each severity | Me |
| 3 | The buggy version was reset at about 16:01 UTC during the hunt; the reports were reproduced before and are not rechecked after the reset `[verify]` | Me |
