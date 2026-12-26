# BUG-16 — After login the user menu shows "User Data not found" where the customer's first and last name must be

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-16 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-AUTH-08 |
| Severity | Minor |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

After login the user menu shows "User Data not found" where the customer's first and last name must be

## SRS ID

FR-AUTH-08

## Severity

Minor — login works and the menu still opens, but every page of a signed-in customer shows a wrong text that reads like an error.

## Environment

| Item | Value |
| ----- | ----- |
| UI under test (buggy version) | https://with-bugs.practicesoftwaretesting.com |
| API under test (buggy version) | https://api-with-bugs.practicesoftwaretesting.com |
| Reference (normal version) | https://practicesoftwaretesting.com, https://api.practicesoftwaretesting.com |
| Browser | Chromium (Playwright 1.66, headless), viewport 1366 × 900 pixels |
| Date | 2026-12-26 |

## Preconditions

- A throwaway customer exists on the buggy version, registered for this test with `POST /users/register`: first name "Qa", last name "Testergjfvlm", date of birth "1996-12-26", phone "0123456789", address "Test Street 1", city "Testville", state "Teststate", country "BD", postcode "1207", email `qa179830049372989e3c5@example.com`, password "<valid password>".
- Nobody is signed in in the browser.

## Steps to reproduce

1. Open `https://with-bugs.practicesoftwaretesting.com/#/auth/login`.
2. Type `qa179830049372989e3c5@example.com` in the email field (`data-test="email"`) and "<valid password>" in the password field (`data-test="password"`).
3. Click "Login" (`data-test="login-submit"`).
4. Read the URL, the page heading and the text of the user menu at the right end of the header.
5. Reload the page and read the user menu again.

## Expected result

FR-AUTH-08: "Given a registered customer, when valid credentials are submitted, then the URL is `/account`, the heading is "My account" and the user menu shows the customer's first and last name"

So the user menu shows "Qa Testergjfvlm".

## Actual result on the buggy version

| Step | What happened |
| ----- | ----- |
| 3 | `POST /users/login` → 200 |
| 4 | URL `/#/account`, heading "My account". The user menu (`data-test="nav-user-menu"`) shows "User Data not found" |
| 5 | The user menu still shows "User Data not found" |

The name is known to the app: `GET /users/me` with the customer's token → 200 with `first_name` "Qa" and `last_name` "Testergjfvlm". The same text "User Data not found" is shown in the header of `/#/account/profile`, `/#/account/favorites`, `/#/account/invoices` and `/#/account/messages`. The menu itself opens and lists My account, My favorites, My profile, My invoices, My messages and Sign out.

Reproduced 5 times on 2026-12-26 (15:42, 15:44, 15:50 and 2 runs at 15:54 UTC), each time with a new throwaway customer: 5 of 5 times "User Data not found".

## Result of the same steps on the normal version

Run on 2026-12-26 at 15:43 UTC with a throwaway customer "Qa Testeryarekh" (deleted afterwards): `POST /users/login` → 200, the URL is `/account`, and the user menu (`data-test="nav-menu"`) shows "Qa Testeryarekh" on `/account/profile`, `/account/favorites`, `/account/invoices` and `/account/messages`. A second customer at 15:52 UTC: the menu shows the first and last name, and the new first name after a profile update ("Qaedit Testerqstbqr"). The normal version shows the name as FR-AUTH-08 says. (The heading "My account" was not read in these 2 runs; it is recorded in `docs/evidence/feature-inventory.md`.)

## Evidence

`docs/defects/evidence/BUG-16.png` — the buggy page `/#/account` after step 3: heading "My account" and the user menu text "User Data not found". No password field is on the screen.
