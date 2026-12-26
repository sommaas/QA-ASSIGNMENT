# BUG-03 — After a successful password change the customer cannot log in: the new password and the old password both get "Invalid email or password"

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-03 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-ACC-05 |
| Severity | Critical |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

After a successful password change the customer cannot log in: the new password and the old password both get "Invalid email or password"

## SRS ID

FR-ACC-05

## Severity

Critical — a customer who changes the password is locked out of the account; neither password works afterwards.

## Environment

| Item | Value |
| ----- | ----- |
| UI under test (buggy version) | https://with-bugs.practicesoftwaretesting.com |
| API under test (buggy version) | https://api-with-bugs.practicesoftwaretesting.com |
| Reference (normal version) | https://practicesoftwaretesting.com, https://api.practicesoftwaretesting.com |
| Browser | Chromium (Playwright 1.66, headless), viewport 1366 × 900 pixels |
| Date | 2026-12-26 |

## Preconditions

- A throwaway customer exists on the buggy version, registered for this test with `POST /users/register`: first name "Qa", last name "Testerxxxxxx" (6 random letters), date of birth "1996-12-26", phone "0123456789", address "Test Street 1", city "Testville", state "Teststate", country "BD", postcode "1207", email `qa<time><random>@example.com` (in the screenshot run: `qa1798300516145a35cab@example.com`), password "<valid password>" (18 characters with uppercase, lowercase, digit and symbol).
- A second value "<new valid password>" is ready: 18 characters with uppercase, lowercase, digit and symbol, different from "<valid password>".
- The customer has 0 failed logins and the account is enabled.

## Steps to reproduce

1. Open `https://with-bugs.practicesoftwaretesting.com/#/auth/login`.
2. Type the customer's email in the email field (`data-test="email"`) and "<valid password>" in the password field (`data-test="password"`). Click "Login" (`data-test="login-submit"`). The page `/#/account` opens.
3. Open `https://with-bugs.practicesoftwaretesting.com/#/account/profile`.
4. In the section "Password" type "<valid password>" in "Current Password" (`data-test="current-password"`), and "<new valid password>" in "New Password" (`data-test="new-password"`) and in "Confirm New Password" (`data-test="new-password-confirm"`).
5. Click "Change Password" (`data-test="change-password-submit"`).
6. On the login page that opens, type the customer's email and "<new valid password>". Click "Login".
7. Send `POST /users/login` to the buggy API with the customer's email and the old "<valid password>".

## Expected result

FR-ACC-05: "With the right current password and a new password that meets FR-AUTH-03 entered twice, the API answers 200 `{"success":true}`; the old password no longer logs in (401) and the new one does (200)"

So step 6 logs the customer in (`POST /users/login` → 200, URL `/account`, heading "My account"), and step 7 answers 401.

## Actual result on the buggy version

| Step | What happened |
| ----- | ----- |
| 5 | `POST /users/change-password` → 200 `{"success":true}`. The page shows "Your password is successfully updated!" and then opens `/#/auth/login` (the customer is signed out) |
| 6 | `POST /users/login` → 401 `{"error":"Unauthorized"}`. The page shows "Invalid email or password", the URL stays `/#/auth/login`, the header still shows "Sign in" |
| 7 | `POST /users/login` → 401 |

The new password does not log in, and the old password does not log in either. The customer has no password that works.

Reproduced 3 times on 2026-12-26, each time with a new throwaway customer:

| Time (UTC) | How | Change request | Login with the new password | Login with the old password |
| ----- | ----- | ----- | ----- | ----- |
| 15:50 | Change in the UI, logins through the API | 200 | 401 | 401 |
| 15:55 | Change in the UI, login with the new password in the UI (screenshot) | 200 | 401 "Invalid email or password" | 401 |
| 15:56 | Change and logins through the API only (`POST /users/change-password` with the customer's token) | 200 `{"success":true}` | 401 | 401 |

The third run shows that the fault is in the buggy API, not only in the page.

## Result of the same steps on the normal version

Run on 2026-12-26 at 15:52 UTC with a throwaway customer (deleted afterwards):

| Step | What happened |
| ----- | ----- |
| 5 | `POST /users/change-password` → 200. The page shows "Your password is successfully updated!" and stays on `/account/profile` |
| 6 | Login with the new password: `POST /users/login` → 200 (checked through the API) |
| 7 | Login with the old password: `POST /users/login` → 401 |

The normal version meets FR-ACC-05.

## Evidence

`docs/defects/evidence/BUG-03.png` — the buggy login page after step 6: the customer's email, the masked new password and the message "Invalid email or password".
