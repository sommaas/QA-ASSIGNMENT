# BUG-10 — `POST /users/login` issues a token that is valid for 15600000 seconds (about 180 days) instead of 300 seconds

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-10 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | API-01 |
| Severity | Major |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

`POST /users/login` issues a token that is valid for 15600000 seconds (about 180 days) instead of 300 seconds

## SRS ID

API-01

## Severity

Major — a session does not end after 300 seconds; a token that is copied or stolen stays usable for about 180 days.

## Environment

| Item | Value |
| ----- | ----- |
| API under test (buggy version) | https://api-with-bugs.practicesoftwaretesting.com |
| Reference API (normal version) | https://api.practicesoftwaretesting.com |
| Date | 2026-12-26 |
| Client | Playwright 1.66 request context, Node 24, header `Accept: application/json` |

## Preconditions

- A throwaway customer account that the tester registered on the buggy API (see step 1).

## Steps to reproduce

1. `POST /users/register` with the body
   `{"first_name":"Qa","last_name":"Testerabcdef","address":"Street 1","city":"City","state":"State","country":"NL","postcode":"1234AA","phone":"0987654321","dob":"1996-12-26","email":"<unique email>","password":"<valid password>"}`
   → 201.
2. `POST /users/login` with the body `{"email":"<unique email>","password":"<valid password>"}`.
3. Read `expires_in` in the answer of step 2.
4. Decode the payload (second part) of the `access_token` and subtract the claim `iat` from the claim `exp`.

## Expected result

API-01: "`POST /users/login` with valid credentials → 200 with `access_token` (non-empty string), `token_type` = "bearer", `expires_in` = 300"

So step 3 shows `expires_in` = 300 (seconds) and step 4 gives 300 seconds.

## Actual result on the buggy API

- Step 2: status 200, body `{"access_token":"<token>","token_type":"bearer","expires_in":15600000}`.
- Step 3: `expires_in` = 15600000 seconds (260000 minutes, about 180.6 days).
- Step 4: `exp` − `iat` = 15600000 seconds.
- Seen in 4 logins of 3 different throwaway customers on 2026-12-26. `GET /users/refresh` also answers `"expires_in":15600000`.
- Not checked: the answer of `GET /users/me` more than 300 seconds after the login.

## Result of the same request on the normal API

Status 200, body `{"access_token":"<token>","token_type":"bearer","expires_in":300}`; `exp` − `iat` = 300 seconds. This is the required answer. The throwaway customer was deleted afterwards.

## Evidence

`docs/defects/evidence/BUG-10.txt`
