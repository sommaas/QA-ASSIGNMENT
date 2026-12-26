# BUG-11 — `POST /users/register` accepts a password with no uppercase letter, with no digit or with no symbol (201 instead of 422)

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-11 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | FR-AUTH-03 |
| Severity | Major |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

`POST /users/register` accepts a password with no uppercase letter, with no digit or with no symbol (201 instead of 422)

## SRS ID

FR-AUTH-03

## Severity

Major — the password policy of a P1 requirement is not enforced, so customer accounts can be created with weak passwords.

## Environment

| Item | Value |
| ----- | ----- |
| API under test (buggy version) | https://api-with-bugs.practicesoftwaretesting.com |
| Reference API (normal version) | https://api.practicesoftwaretesting.com |
| Date | 2026-12-26 |
| Client | Playwright 1.66 request context, Node 24, header `Accept: application/json` |

## Preconditions

- None. No login is needed.
- Each request uses a new unique email (for example `qa<time><random>@example.com`), so the duplicate-email rule cannot cause the answer.
- The passwords below are examples of the pattern that was sent (4 fixed characters and 8 random lowercase letters). They belong to no existing account.

## Steps to reproduce

1. `POST /users/register` with the body
   `{"first_name":"Qa","last_name":"Testerabcdef","address":"Street 1","city":"City","state":"State","country":"NL","postcode":"1234AA","phone":"0987654321","dob":"1996-12-26","email":"<unique email 1>","password":"qa9!kdmwpzra"}`
   (12 characters, no uppercase letter).
2. The same body with a new unique email and `"password":"Qa!!kdmwpzra"` (12 characters, no digit).
3. The same body with a new unique email and `"password":"Qa99kdmwpzra"` (12 characters, no symbol).

## Expected result

FR-AUTH-03: "A password is accepted only if it has at least 8 characters, 1 uppercase letter, 1 lowercase letter, 1 digit and 1 symbol. API: 7 characters → 422 "The password field must be at least 8 characters."; no symbol → 422 "The password field must contain at least one symbol."; no uppercase or no lowercase → 422 "The password field must contain at least one uppercase and one lowercase letter."; no digit → 422 "The password field must contain at least one number.""

So each of the 3 steps answers status 422 with the message for its rule, and no account is created.

## Actual result on the buggy API

| Step | Password | Status | Body |
| ----- | ----- | ----- | ----- |
| 1 | No uppercase letter | 201 | New user with `"role":"user"` and an `id` (run 1: 10, run 2: 23) |
| 2 | No digit | 201 | New user with an `id` (run 1: 11, run 2: 24) |
| 3 | No symbol | 201 | New user with an `id` (run 1: 12, run 2: 25) |

- Seen in 2 runs on 2026-12-26. In run 1 a password with no lowercase letter was also accepted (201, id 13).
- Only the length rule works: a 7-character password → 422.
- The 201 body also holds a `password` key (API-03 says the answer has no `password` field).

## Result of the same request on the normal API

The normal API refuses a text `address`, so its body was `{"first_name":"Qa","last_name":"Tester<6 characters>","dob":"1996-12-26","email":"<unique email>","password":"<as in the step>"}`.

| Step | Status | Body |
| ----- | ----- | ----- |
| 1 | 422 | `{"password":["The password field must contain at least one uppercase and one lowercase letter."]}` |
| 2 | 422 | `{"password":["The password field must contain at least one number."]}` |
| 3 | 422 | `{"password":["The password field must contain at least one symbol."]}` |

These are the required answers; no account was created. The unchanged body of step 1 sent to the normal API also answers 422 and names the password rule: `{"address":["The address field must be an array."],"password":["The password field must contain at least one uppercase and one lowercase letter."]}`.

## Evidence

`docs/defects/evidence/BUG-11.txt`
