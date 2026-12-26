# BUG-09 — "Update Profile" does not save: the page shows "Resource not found" and the profile keeps the old values

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-09 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-ACC-03 |
| Severity | Major |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

"Update Profile" does not save: the page shows "Resource not found" and the profile keeps the old values

## SRS ID

FR-ACC-03

## Severity

Major — no customer can change any profile field in the UI and there is no other way in the UI; no data is lost.

## Environment

| Item | Value |
| ----- | ----- |
| UI under test (buggy version) | https://with-bugs.practicesoftwaretesting.com |
| API under test (buggy version) | https://api-with-bugs.practicesoftwaretesting.com |
| Reference (normal version) | https://practicesoftwaretesting.com, https://api.practicesoftwaretesting.com |
| Browser | Chromium (Playwright 1.66, headless), viewport 1366 × 900 pixels |
| Date | 2026-12-26 |

## Preconditions

- A throwaway customer exists on the buggy version, registered for this test with `POST /users/register`: first name "Qa", last name "Testerxxxxxx" (6 random letters), date of birth "1996-12-26", phone "0123456789", address "Test Street 1", city "Testville", state "Teststate", country "BD", postcode "1207", email `qa<time><random>@example.com` (in the screenshot run: `qa1798300555730d4f45f@example.com`, user ID 44), password "<valid password>".
- The customer is signed in through the login form (`/#/auth/login`).

## Steps to reproduce

1. Open `https://with-bugs.practicesoftwaretesting.com/#/account/profile`.
2. Check that the field "Phone" (`data-test="phone"`) shows "0123456789".
3. Replace the value of "Phone" with "0987654321". Change no other field.
4. Click "Update Profile" (`data-test="update-profile-submit"`).
5. Reload the page `/#/account/profile` and read the field "Phone".
6. Send `GET /users/me` to the buggy API with the customer's token and read `phone`.

## Expected result

FR-ACC-03: "Changing a field and clicking "Update Profile" shows "Your profile is successfully updated!"; after a reload the new value is shown."

So step 4 shows "Your profile is successfully updated!", and steps 5 and 6 show the phone "0987654321".

## Actual result on the buggy version

| Step | What happened |
| ----- | ----- |
| 4 | The page sends `PUT /user/44` (the path says `/user/`, not `/users/`) → 404 `{"message":"Resource not found"}`. A red message "Resource not found" is shown under the button for about 3 seconds. The message "Your profile is successfully updated!" is not shown |
| 5 | "Phone" shows "0123456789" (the old value) |
| 6 | `phone` = "0123456789" (the old value) |

The same happens when the first name and the city are changed (run of 15:50 UTC): `PUT /user/<id>` → 404 and `GET /users/me` returns the old values.

Control: with the same customer and the same token, `PUT /users/44` sent straight to the buggy API → 200 `{"success":true}`. The API can save the profile; the page calls an address that does not exist.

Reproduced 4 times on 2026-12-26 (15:50, 2 runs at 15:54, and 15:55 UTC), each time with a new throwaway customer: 4 of 4 times 404 and no change.

## Result of the same steps on the normal version

Run on 2026-12-26 at 15:52 UTC with a throwaway customer (deleted afterwards):

| Step | What happened |
| ----- | ----- |
| 4 | The page sends `PUT /users/<id>` → 200. The page shows "Your profile is successfully updated!" |
| 5 | "Phone" shows "0987654321" |
| 6 | `phone` = "0987654321" |

A second change (first name to "Qaedit", city to "Newcity") was also saved and shown after a reload. The normal version meets FR-ACC-03.

## Evidence

`docs/defects/evidence/BUG-09.png` — the buggy profile page after step 4: "Phone" holds the typed "0987654321" and the red message "Resource not found" is shown under "Update Profile". No password is on the screen (the three password fields are empty).
