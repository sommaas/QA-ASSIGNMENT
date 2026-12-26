# ADR 0002 — Test data and authentication

| Item | Value |
| ----- | ----- |
| Version | 1.0 |
| Date | 2026-12-26 |
| Status | Accepted. Drafted by the AI; to be confirmed by me before submission |
| Decides | Which accounts the tests use, how a test gets a session, how test data is made and removed |
| SRS IDs that drive it | API-01, API-06, API-07, FR-AUTH-11, FR-AUTH-13, FR-AUTH-17, API-13, API-14 to API-17, NFR-06, section 2.3 |

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First version | Task A8, `docs/prompts/08-adr.md` |

## 1. Context

Every fact was observed in task A7 (`docs/evidence/a7-verification.md`).

| # | Fact | Check |
| - | ----- | ----- |
| C1 | A token is valid for 300 seconds: 200 at 290 seconds, 401 at 310 seconds | V12 |
| C2 | `GET /users/refresh` gives a new token and the old one stops working at once; a refresh with the old one → 401 | V13 |
| C3 | Two logins of one account get independent tokens; refreshing or logging out one does not affect the other | V68 |
| C4 | A token placed in `localStorage["auth-token"]` before the page loads gives a signed-in page with no login form | V66 |
| C5 | A cart ID placed in `sessionStorage["cart_id"]` shows that cart. `sessionStorage` belongs to one tab: a new tab of the same signed-in context had no cart. A saved Playwright storage state holds cookies and `localStorage` only (Playwright documentation) | V66, `storage-check-output.txt` |
| C6 | 3 failed logins lock an account; only a success before that, or an admin, resets the counter | V08 |
| C7 | Forgot password changes the account's password at once | V10 |
| C8 | The shared database is reset on a schedule that is not published (no reset was seen in 52 minutes); after a reset the project account no longer exists | V69, SRS 2.2 |
| C9 | Other users change the shared data: a product appeared in 2 hours; the admin account is public | V70 |
| C10 | An order is accepted only with the city and state of `GET /postcode-lookup` | V38 |
| C11 | An order's status and PDF state change by themselves within minutes | V47 |
| C12 | The API has no delete operation for invoices or contact messages; a user who wrote a message reply cannot be deleted (409) | `openapi.json`, V61 |
| C13 | Carts and favourites can be deleted by their owner (204); brands, categories and users only with the admin token (401 without a token, 403 with a customer token, 204 with the admin token) | V61, `verify-api-output.txt` |

## 2. Decision 1 — accounts

| Account | Used for | Never used for |
| ----- | ----- | ----- |
| Project customer account (`USER_EMAIL`, `USER_PASSWORD` in `.env`) | Signed-in UI tests, orders, favourites, own invoices and messages | Wrong-password tests, password change, forgot password, profile changes that alter email or password |
| Throwaway customer, made by the test through `POST /users/register` with a unique `@example.com` address | Lock-out, disabled account, password change, forgot password, profile update, the "other customer" of every data-isolation test | — |
| Demo admin (`ADMIN_EMAIL`, `ADMIN_PASSWORD` in `.env`) | Removing records the tests created; admin-only tests on records the tests created; reading admin pages | Any change to the admin account itself, to seeded records or to other people's records |

The setup project registers the project account again when its login answers 401 (C8), with the name and address values from `.env`.

Options considered:

| Option | Result |
| ----- | ----- |
| Use the shared demo customer accounts | Rejected: the brief forbids changing other people's data, and anyone can lock or change them |
| One own account for everything | Rejected: one wrong-password test too many locks it for the whole run (C6) |
| **Own account for positive flows, throwaway users for everything that can damage an account** | **Chosen** |

## 3. Decision 2 — how a test gets a session

| Option | For | Against | Result |
| ----- | ----- | ----- | ----- |
| A. Log in through the form in every UI test | Closest to a user | About 2 seconds and 4 requests per test; 40 tests repeat a step that only FR-AUTH-08 is about | Rejected |
| B. One login in a setup project; every worker uses the saved storage state for the whole run | The usual Playwright pattern | The token is dead after 300 seconds (C1); when one page refreshes it, every other worker's copy stops working (C2) | Rejected |
| C. One login in the setup project, then each worker renews for itself through the API | Works for a run of any length; no worker can break another (C3) | A small fixture is needed | **Chosen** |

How option C works:

1. The `setup` project makes sure the project account exists, logs in **once through the login form**, checks that `/account` is shown, and saves the storage state to `.auth/customer.json` with the time of the login. If this fails, no UI test starts.
2. A fixture gives each UI test a signed-in browser context. It uses the saved state while that login is younger than 200 seconds. After that the worker logs in through `POST /users/login` and builds the same storage state itself (C4). A worker reuses its own login until it is 200 seconds old.
3. 200 seconds plus the 60-second test timeout is less than 300 seconds, so no token expires inside a test and the app never refreshes one that another worker holds.
4. A test that ends or replaces a session (sign-out, refresh, logout, password change, forgot password, lock-out, token-expiry behaviour) never uses the shared login: it makes its own through the API, on a throwaway user where the account itself is changed.
5. API tests get a token from a worker-scoped fixture with the same 200-second rule.
6. `.auth/` is in `.gitignore`. No token is written to a log, a report title or an attachment.

## 4. Decision 3 — test data

| Rule | Detail | Fact |
| ----- | ----- | ----- |
| A test makes what it needs through the API | Cart: `POST /carts`, `POST /carts/{id}`, then the ID is put into `sessionStorage` for a UI test. Favourite, message, order, brand, category, user: their `POST` endpoints | C5 |
| A test removes what it made | In a fixture teardown, so it also runs when the test fails: carts and favourites with the owner's token; throwaway users, brands and categories with the admin token | C13 |
| What cannot be removed is kept small and marked | Orders and messages stay until the database reset. Each carries the run marker in a text field where one exists. Target: at most 15 orders and 5 messages per full run | C12 |
| Names are unique | `qa-<run id>-<worker>-<random>` in every email, slug and name | CLAUDE.md section 7 |
| No fixed IDs, names or counts from the seeded data | A test asks the API for "an in-stock product", "an out-of-stock product", "a sub-category with products" and compares the UI with that answer | C9 |
| The order builder asks the postcode lookup first | City and state come from `GET /postcode-lookup` for the test's country and postal code | C10 |
| Order status is asserted only right after the order | Later values are not stable | C11 |
| A throwaway user is never left locked or disabled where a later step needs it | One user per test | C6 |
| Never: forgot password or wrong passwords on the project account or a demo account | Only on a throwaway user or an email that does not exist | C6, C7 |
| Never: update or delete a record the run did not create | Admin tests act only on records carrying the run marker | Brief, CLAUDE.md |

Options considered:

| Option | Result |
| ----- | ----- |
| Rely on the seeded demo data (fixed product IDs and counts) | Rejected: the data changes under the tests (C9) and is reset on an unknown schedule (C8) |
| Create all data by clicking through the UI | Rejected: slow, and a cart or favourite test would fail for a defect in a different screen |
| Replace API answers with canned ones (`page.route`) | Rejected for every test of a requirement: such a test passes against a broken back end. Allowed only to show a state the app cannot be put into from outside, and such a test is tagged `@mocked` and counts for no requirement |
| **Create through the API, remove in teardown, discover instead of assuming** | **Chosen** |

## 5. Consequences

| # | Consequence | What is done about it |
| - | ----- | ----- |
| 1 | Each full run leaves up to 15 orders and 5 messages in the shared demo | Stated in the test plan; they carry the run marker; the database reset removes them |
| 2 | The suite needs the admin password to clean up | It is a secret in `.env` and in the CI secrets; a missing value stops the run in the setup project with a message that names the variable, not its value |
| 3 | Tests discover their data, so a run can meet a catalog with no out-of-stock product | Such a test is skipped with a reason that says which data was missing; a skip is reported, not counted as a pass |
| 4 | Data-isolation tests need two customers | The second one is a throwaway user made and removed by the test; a positive control (the owner reads the record with 200) is part of the same test, so a 404 cannot pass for the wrong reason |
| 5 | A database reset in the middle of a run fails tests for a reason that is not a defect | The execution report compares the admin record's `created_at` at the start and the end of the run; a changed value marks the run as invalid |
