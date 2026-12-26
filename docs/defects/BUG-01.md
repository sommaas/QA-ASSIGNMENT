# BUG-01 — `GET /invoices` without a token returns the invoices of all customers (200 instead of 401)

| Item | Value |
| ----- | ----- |
| Defect ID | BUG-01 |
| Version of this report | 1.0, 2026-12-26 |
| Found in | Buggy version (task B9), by scripted exploration with Playwright |
| SRS ID | API-04 |
| Severity | Critical |
| Status | Open. GitHub Issue: to be created from this file when the repository is on GitHub |

## Title

`GET /invoices` without a token returns the invoices of all customers (200 instead of 401)

## SRS ID

API-04

## Severity

Critical — anyone on the internet can read the orders, billing addresses and payment account data of every customer with no login.

## Environment

| Item | Value |
| ----- | ----- |
| API under test (buggy version) | https://api-with-bugs.practicesoftwaretesting.com |
| Reference API (normal version) | https://api.practicesoftwaretesting.com |
| Date | 2026-12-26 |
| Client | Playwright 1.66 request context, Node 24, header `Accept: application/json` |

## Preconditions

- No login and no token. The request carries no `Authorization` header and no cookie.
- At least 1 invoice exists in the buggy database (the seeded demo data holds 10 invoices).

## Steps to reproduce

1. Send `GET /invoices` to the buggy API with the header `Accept: application/json` and without an `Authorization` header. No body.

## Expected result

API-04: "`GET /users/me`, `GET /invoices`, `GET /favorites`, `POST /favorites`, `GET /messages` with no token or a malformed token → 401 `{"message":"Unauthorized"}`"

So the answer is status 401 with the body `{"message":"Unauthorized"}` and no invoice data.

## Actual result on the buggy API

- Status 200.
- The body is a paged list: `"total":10`, and `data` holds invoices with `user_id` 2 and `user_id` 3 (2 different customers).
- Each invoice shows `invoice_number`, `billing_address`, `billing_city`, `billing_state`, `billing_country`, `billing_postcode`, `total`, `payment_method`, `payment_account_name`, `payment_account_number`, `status` and `invoicelines`.
- First invoice of the list: `"id":7,"user_id":2,"invoice_number":"INV-2022000002","total":22.66,"payment_method":"Cash on Delivery"`.
- Seen in 4 runs on 2026-12-26. The other protected endpoints of the buggy API (`GET /users/me`, `GET /favorites`, `GET /messages`, `GET /invoices/7`) answer 401 without a token.

## Result of the same request on the normal API

Status 401, body `{"message":"Unauthorized"}` (seen in 2 runs). This is the required answer.

## Evidence

`docs/defects/evidence/BUG-01.txt`
