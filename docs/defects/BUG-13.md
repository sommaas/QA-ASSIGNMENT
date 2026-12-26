# BUG-13 — An admin cannot save a change to a user whose postal code and phone hold only digits: "The postcode field must be a string. The phone field must be a string."

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-13 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-ADM-10 |
| Severity | Major |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

An admin cannot save a change to a user whose postal code and phone hold only digits: "The postcode field must be a string. The phone field must be a string."

## SRS ID

FR-ADM-10

## Severity

Major — the admin changes one field (the first name) and the save is refused with an error about 2 fields the admin did not touch; nothing is saved. A way around exists: type the postal code and the phone again before saving.

## Environment

| Item | Value |
| ----- | ----- |
| UI under test (buggy version) | https://with-bugs.practicesoftwaretesting.com |
| API under test (buggy version) | https://api-with-bugs.practicesoftwaretesting.com |
| Reference (normal version) | https://practicesoftwaretesting.com, https://api.practicesoftwaretesting.com |
| Browser | Chromium (Playwright 1.66, headless), viewport 1280 × 1300 pixels |
| Date | 2026-12-26 |

## Preconditions

- A throwaway customer exists on the buggy version, registered for this test with `POST /users/register`: first name "Qa", last name "Hunterxxxxxxxx" (8 random letters, in the screenshot run "Hunterorsazgql"), date of birth "1996-12-26", address "Test street 1", city "Dhaka", state "Dhaka", country "BD", postcode "1207", phone "0123456789", email `qa<time><random>@example.com`, password "<valid password>".
- The admin is signed in as "<admin>". In the test run the session was started by an API login and the token was put in the browser's `sessionStorage` key `auth-token`; no other step used the API.

## Steps to reproduce

1. Open `https://with-bugs.practicesoftwaretesting.com/#/admin/users`.
2. Type the customer's last name in the search field (`data-test="user-search-query"`) and click "Search" (`data-test="user-search-submit"`). The list shows 1 row with the customer.
3. Click "Edit" in that row (`data-test="user-edit-<id>"`). The page "Edit User" opens. "Postal code" shows "1207" and "Phone" shows "123456789".
4. Replace the text in "First Name" (`data-test="first-name"`) with "Qaedited" and the text in "City" (`data-test="city"`) with "Khulna". Do not touch any other field.
5. Click "Save" (`data-test="user-submit"`).
6. Open `https://with-bugs.practicesoftwaretesting.com/#/admin/users` again and search for the customer's last name.

## Expected result

FR-ADM-10: "An admin can add, edit and delete users"

So step 5 saves the change (`PUT /users/{id}` → 200, message "User saved!" as on the normal version), and step 6 shows the row with the name "Qaedited Hunterxxxxxxxx".

## Actual result on the buggy version

| Step | What happened |
| ----- | ----- |
| 3 | "Phone" shows "123456789": the first digit "0" of the registered phone "0123456789" is not shown |
| 5 | A red message under the form: "The postcode field must be a string. The phone field must be a string." |
| 5 | `PUT /users/<id>` → 422 `{"postcode":["The postcode field must be a string."],"phone":["The phone field must be a string."]}`. The request body holds `"postcode":1207,"phone":123456789` (numbers, not text) |
| 6 | The row still shows "Qa Hunterxxxxxxxx". `GET /users/me` with the customer's token still gives first name "Qa" and city "Dhaka" |

Nothing is saved.

Reproduced 3 times on 2026-12-26 between 16:08 and 16:13 UTC, each time with a new throwaway customer (IDs 6, 7 and 8, all deleted afterwards):

| Run | Change | Result of "Save" |
| ----- | ----- | ----- |
| 1 | First name "Qaedited", city "Khulna" | "The postcode field must be a string. The phone field must be a string.", `PUT /users/6` → 422 |
| 2 | First name "Qaedited", city "Khulna" (screenshot) | Same message, `PUT /users/7` → 422 |
| 3 | First name "Qaedited" only | Same message, `PUT /users/8` → 422. Then "1207" was typed again in "Postal code" and "0123456789" in "Phone", and "Save" was clicked again: `PUT /users/8` → 200 `{"success":true}` and the first name became "Qaedited" |

Run 3 shows the cause: the form sends the postal code and the phone as numbers when the admin does not type them again.

## Result of the same steps on the normal version

Run on 2026-12-26 at 16:10 UTC on `https://practicesoftwaretesting.com/admin/users` with a throwaway customer registered with the same data (postal code "1207", phone "0123456789"; deleted afterwards):

| Step | What happened |
| ----- | ----- |
| 3 | The page "Edit User" opens with the customer's data |
| 5 | The page shows "User saved!". `PUT /users/<id>` → 200 `{"success":true}`. The request body holds `"phone":"0123456789"` and `"postal_code":"1207"` (text) |
| 6 | The row shows "Qaedited Hunterxxxxxxxx". `GET /users/me` with the customer's token gives first name "Qaedited" and city "Khulna" |

The normal version meets FR-ADM-10 for this edit.

## Evidence

`docs/defects/evidence/BUG-13.png` — the buggy page "Edit User" after step 5 (run 2): first name "Qaedited", city "Khulna", postal code "1207", phone "123456789" and the red message "The postcode field must be a string. The phone field must be a string.". The customer's email field is covered by a coloured box.
