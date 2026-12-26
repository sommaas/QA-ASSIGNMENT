# BUG-02 — `GET /users` with a customer token returns the list of all users with their `email` and `password` fields (200 instead of 403)

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-02 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | API-05 |
| Severity | Critical |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

`GET /users` with a customer token returns the list of all users with their `email` and `password` fields (200 instead of 403)

## SRS ID

API-05

## Severity

Critical — any registered customer can read the personal data of every other user, and each record carries a `password` field.

## Environment

| Item | Value |
| ----- | ----- |
| API under test (buggy version) | https://api-with-bugs.practicesoftwaretesting.com |
| Reference API (normal version) | https://api.practicesoftwaretesting.com |
| Date | 2026-12-26 |
| Client | Playwright 1.66 request context, Node 24, header `Accept: application/json` |

## Preconditions

- A throwaway customer account that the tester registered (role "user"). No admin rights.
- The buggy API needs these fields for registration: `first_name`, `last_name` (letters only), `address`, `city`, `country`, `email`, `password`.

## Steps to reproduce

1. `POST /users/register` with the body
   `{"first_name":"Qa","last_name":"Testerabcdef","address":"Street 1","city":"City","state":"State","country":"NL","postcode":"1234AA","phone":"0987654321","dob":"1996-12-26","email":"<unique email>","password":"<valid password>"}`
   → 201 with `"role":"user"`.
2. `POST /users/login` with the body `{"email":"<unique email>","password":"<valid password>"}` → 200. Keep the `access_token`.
3. `GET /users` with the header `Authorization: Bearer <access_token of step 2>`. No body.

## Expected result

API-05: "`GET /users`, `GET /reports/total-sales-of-years` with a customer token → 403 `{"message":"Forbidden"}`"

So step 3 answers status 403 with the body `{"message":"Forbidden"}` and no user data.

## Actual result on the buggy API

- Step 3: status 200.
- The body is a paged list: `"total":15`, 15 users in `data`.
- Each user has the keys `id`, `first_name`, `last_name`, `address`, `city`, `state`, `country`, `postcode`, `phone`, `dob`, `email`, `password`, `role`, `enabled`, `failed_login_attempts`.
- The `password` field of each user holds a string of 64 characters. The value was not recorded.
- First user of the list: `"id":2,"first_name":"Jane","last_name":"Doe","city":"Vienna","country":"Austria","dob":"1980-02-02"`.
- Seen in 2 runs on 2026-12-26 with 2 different throwaway customers (id 9 and id 21).
- With the same token, `GET /reports/total-sales-of-years` also answers 200 `[{"year":2026,"total":85.6}]` (the normal API answers 403).

## Result of the same request on the normal API

Status 403, body `{"message":"Forbidden"}`, with the token of a throwaway customer. This is the required answer. The throwaway customer was deleted afterwards.

## Evidence

`docs/defects/evidence/BUG-02.txt`
