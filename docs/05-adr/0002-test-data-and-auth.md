# ADR 0002 — Test data and authentication

| Item | Value |
| ----- | ----- |
| Version | 1.3 |
| Date | 2026-12-26 |
| Status | Proposed. Drafted by the AI; it becomes "Accepted" on the day I confirm it. Section 6 lists 3 points where it departs from `CLAUDE.md` and that I must decide |
| Decides | Which accounts the tests use, how a test gets a session, how test data is made and removed |
| SRS IDs that drive it | API-01, API-06, API-07, FR-AUTH-11, FR-AUTH-13, FR-AUTH-17, API-13, API-14 to API-17, API-20, NFR-06, sections 2.2 and 2.3 |

## Change history

| Version | Date | Change | Source |
| ----- | ----- | ----- | ----- |
| 1.0 | 2026-12-26 | First version | Task A8, `docs/prompts/08-adr.md` |
| 1.1 | 2026-12-26 | Status "Proposed"; the hourly reset as an observed fact; both cart keys; rules for per-user data in parallel runs, for users that cannot be deleted, for a failed admin login, for the admin session and for the run marker; one rule for replaced API answers; the two departures from `CLAUDE.md` named | Review round DESIGN-R1, findings 27 to 37 (`docs/00-ai-review-log.md`) |
| 1.2 | 2026-12-26 | The data target per full run is the budget of QA strategy v2.0, section 7.1 (30 orders, 10 messages, 6 users instead of 15, 5 and 3, which the planned tests exceed); at most 2 full runs per hour; the run stops when the budget is reached | Review round STRATEGY-R1, finding 30 |
| 1.3 | 2026-12-26 | The budget holds per hour for all runs together; the start rule of a full run depends on its measured time; a customer who only sent a contact message can be deleted (checked); 1 shared order or message per test file for tests that only read it or assert only their own change (departure O-3) | Review round PLAN-R1, findings 13, 15, 16, 17 |

## 1. Context

Each fact names where it was observed. Most come from task A7 (`docs/evidence/a7-verification.md`); the others say so.

| # | Fact | Source |
| - | ----- | ----- |
| C1 | A token is valid for 300 seconds: 200 at 290 seconds, 401 at 310 seconds | V12 |
| C2 | `GET /users/refresh` gives a new token and the old one stops working at once; a refresh with the old one → 401 | V13 |
| C3 | Two logins of one account get independent tokens; refreshing or logging out one does not affect the other | V68 |
| C4 | A token placed in `localStorage["auth-token"]` before the page loads gives a signed-in page with no login form. The app calls refresh only at a page load whose `GET /users/me` answered 401, that is with a token older than 300 seconds | V66, V14 |
| C5 | A cart placed in `sessionStorage` is shown by the app. Both keys are needed: with `cart_id` alone the cart page shows the lines but the badge is missing on other pages; with `cart_id` and `cart_quantity` the badge is right from the first page. `sessionStorage` belongs to one tab, and a saved Playwright storage state holds cookies and `localStorage` only (Playwright documentation) | V66; `design-checks-output.txt` E2; `storage-check-output.txt` (task A4) |
| C6 | 3 failed logins lock an account; only a success before that, or an admin, resets the counter | V08 |
| C7 | Forgot password changes the account's password at once | V10 |
| C8 | The shared database was reset twice, 1 hour apart (admin `created_at` 11:00:17, then 12:00:19). After the reset the project account, its invoices and another user's product were gone | `reset-observed.txt` |
| C9 | Other users change the shared data all the time: 20 orders by all users in the 42 minutes after a reset. The admin account is public | V70; `reset-observed.txt`; SRS 2.1 |
| C10 | An order is accepted only with the city and state of `GET /postcode-lookup` | V38 |
| C11 | An order's status and PDF state change by themselves within minutes | V47 |
| C12 | The API has no delete operation for invoices or contact messages. A user who placed an order or wrote a message reply cannot be deleted: 409 "Seems like this customer is used elsewhere." A customer who only sent a contact message can be deleted (204); the message stays | `openapi.json`; V61; `design-checks-output.txt` E3; `message-user-delete-check-output.txt` |
| C13 | A cart is deleted by its ID with no token (it has no owner). A favourite is deleted with its owner's token. Brands, categories and users are deleted only with the admin token (401 with no token, 403 with a customer token, 204 with the admin token) | V61; `verify-api-output.txt`; SRS API-11 |
| C14 | A favourite is unique per user and product (409 "Duplicate Entry"); a customer's lists of invoices, favourites and messages show everything that account ever wrote | V53; `docs/03-data-model.md` |
| C15 | The API limits a first name to 40 characters and a last name to 20 | V48 |

## 2. Decision 1 — accounts

| Account | Used for | Never used for |
| ----- | ----- | ----- |
| Project customer account (`USER_EMAIL`, `USER_PASSWORD` in `.env`) | The form login in the setup project; signed-in UI tests; the **owner** side of data-isolation tests (its orders and invoices) | Wrong-password tests, password change, forgot password, profile changes that alter email or password |
| Throwaway customer, made by the test through `POST /users/register` with a unique `@example.com` address | Lock-out, disabled account, password change, forgot password, profile update; the **other customer** of every data-isolation test; any test that asserts on a whole per-user list | — |
| Demo admin (`ADMIN_EMAIL`, `ADMIN_PASSWORD` in `.env`) | Removing records the run created; admin-only tests on records the run created; reading admin pages | Any change to the admin account itself, to seeded records or to other people's records |

Rules that follow:

| # | Rule | Reason |
| - | ----- | ----- |
| 1 | The setup project registers the project account again when its login answers 401 | C8: after a reset the account is gone |
| 2 | The setup project logs in as admin before any test creates data. When that login fails, the run stops and is reported as an environment failure | C9: anyone can lock the public admin account or replace its password; without it nothing can be removed |
| 3 | A test that writes data which is unique or listed per user (a favourite, a profile change) uses its own throwaway user, or asserts only on the record it created, found by its ID | C14: up to 4 workers and 3 browser projects use the project account at the same time |
| 4 | In a data-isolation test the project account owns the order and the throwaway user is the one who must be refused | C12: a throwaway user who placed an order could not be deleted afterwards |
| 5 | Wrong passwords and forgot password are sent only for an email that does not exist or for a throwaway user the test created | C6, C7; SRS 2.3 |

The brief says "Use your own registered account in automation". That is the project customer account. An admin account cannot be registered, so the public demo admin is the only way to remove what the run created and to test FR-ADM requirements; it is used for nothing else.

Options considered:

| Option | Result |
| ----- | ----- |
| Use the shared demo customer accounts | Rejected: the brief forbids changing other people's data, and anyone can lock or change them |
| One own account for everything | Rejected: one wrong-password test too many locks it for the whole run (C6), and parallel workers collide on its per-user data (C14) |
| **Own account for positive flows, throwaway users for everything that can damage an account or needs a list of its own** | **Chosen** |

## 3. Decision 2 — how a test gets a session

| Option | For | Against | Result |
| ----- | ----- | ----- | ----- |
| A. Log in through the form in every UI test | Closest to a user | About 2 seconds and 4 requests per test; 40 tests repeat a step that only FR-AUTH-08 is about | Rejected |
| B. One login in a setup project; every worker uses the saved storage state for the whole run | The usual Playwright pattern, and the wording of `CLAUDE.md` | The token is dead after 300 seconds (C1). After that the first page load refreshes it, and every other worker's copy stops working (C2, C4) | Rejected |
| C. One form login in the setup project; a stored login is used for at most 200 seconds, then the worker makes its own through the API | Works for a run of any length; no worker can break another (C3) | A small fixture is needed | **Chosen** |

How option C works:

1. The `setup` project makes sure the project account exists, logs in **once through the login form**, checks that `/account` is shown, and saves the storage state to `.auth/customer.json` with the time of the login. If this fails, no UI test starts.
2. A fixture gives each UI test a signed-in browser context. It uses the saved state while that login is younger than 200 seconds. After that the worker logs in through `POST /users/login` and builds the same storage state itself (C4). A worker reuses its own login until it is 200 seconds old.
3. 200 seconds plus the 60-second test timeout is less than 300 seconds. So no token is older than 300 seconds at a page load, the app never calls refresh inside a normal test (C4), and a token held by several workers is never replaced under them.
4. A test that ends or replaces a session (sign-out, refresh, logout, password change, forgot password, lock-out) never uses a shared login: it makes its own through the API, on a throwaway user where the account itself is changed.
5. The tests of the token lifetime (API-06, NFR-05, FR-AUTH-17) need 310 to 320 real seconds. They are a separate group with its own timeout and its own login (ADR 0001, section 6).
6. API tests get a token from a worker-scoped fixture with the same 200-second rule.
7. Admin UI tests and admin API calls use the same fixture with the admin credentials. The admin state is kept in memory, not in a file.
8. `.auth/` is in `.gitignore`. No token is written to a log, a report title or an attachment.

## 4. Decision 3 — test data

| Rule | Detail | Fact |
| ----- | ----- | ----- |
| A test makes what it needs through the API | Cart: `POST /carts`, `POST /carts/{id}`, then `cart_id` and `cart_quantity` are put into `sessionStorage` for a UI test. Favourite, message, order, brand, category, user: their `POST` endpoints | C5 |
| A test removes what it made | In a fixture teardown, so it also runs when the test fails: carts by their ID; favourites with the owner's token; throwaway users, brands and categories with the admin token | C13 |
| A teardown that is refused does not fail the test | A 409 on deleting a user is recorded in the run log with the user's marker; any other teardown error is reported as a warning of the run | C12 |
| What cannot be removed is kept small and marked | Orders, messages, and users who placed an order or wrote a reply stay until the hourly reset. Budget per hour, between two resets, for all runs together: at most 30 orders, 10 messages and 6 left-over users, counted by the fixtures in a file that is kept until the admin record's `created_at` changes; a run that reaches a budget stops (QA strategy 7.1 and 8.2, S5). At most 2 full runs are started per hour. Tests that only read an order or a message, or assert only their own change after reading its state, share 1 record per test file (departure O-3, section 6) | C8, C12 |
| Names are unique | The run marker is `qa` + the start time of the run in base 36 (8 characters) + the worker number (1 or 2 digits) + 4 random characters: at most 16 characters. It goes into the email (`<marker>@example.com`), the slug and the name of a brand or category, and the first name of a throwaway user (`Qa` + marker, at most 18 characters). The last name is the fixed word `Throwaway` (9 characters) | C15; `CLAUDE.md` section 7 |
| No fixed IDs, names or counts from the seeded data | A test asks the API for "an in-stock product", "an out-of-stock product", "a sub-category with products" and compares the UI with that answer | C9 |
| The order builder asks the postcode lookup first | City and state come from `GET /postcode-lookup` for the test's country and postal code; the street is free | C10 |
| Order status is asserted only right after the order, or right after the test set it | Later values are not stable | C11 |
| One throwaway user per test | A user that a test locked, disabled or changed is never used by another test | C6 |
| A full run starts no later than 60 minutes minus its measured time minus 5 minutes after the full hour; until the time is measured, no later than minute 30 | A run must not cross the reset; QA strategy 8.3 X10 allows up to 23 minutes | C8 |
| Never: forgot password or wrong passwords on the project account or a demo account | Only on a throwaway user or an email that does not exist | C6, C7 |
| Never: update or delete a record the run did not create | Admin tests act only on records carrying the run marker | Brief, `CLAUDE.md` |

Options considered:

| Option | Result |
| ----- | ----- |
| Rely on the seeded demo data (fixed product IDs and counts) | Rejected: the data changes under the tests (C9) and is reset every hour (C8) |
| Create all data by clicking through the UI | Rejected: a cart or favourite test would fail for a defect in a different screen, and each test would take several times as long |
| Replace API answers with canned ones (`page.route`) | Rejected as a way to test a requirement: such a test passes against a broken back end. Allowed only to show a screen state that cannot be produced from outside. Such a test carries the tag `@mocked` and, as every test must, the ID of the requirement it illustrates; the traceability matrix does not count it as coverage of that requirement (the same rule is in `docs/02-architecture.md`, seam S8) |
| **Create through the API, remove in teardown, discover instead of assuming** | **Chosen** |

## 5. Consequences

| # | Consequence | What is done about it |
| - | ----- | ----- |
| 1 | Each full run leaves up to 30 orders, 10 messages and 6 users in the shared demo | Stated in the test plan; they carry the run marker; the hourly reset removes them; the execution report gives the real numbers per run |
| 2 | The suite needs the admin password to clean up | It is a secret in `.env` and in the CI secrets; a missing value stops the run in the setup project with a message that names the variable, not its value |
| 3 | The admin login can fail for a reason outside the project (C9) | Rule 2 of decision 1: the run stops before any data is created |
| 4 | Tests discover their data, so a run can meet a catalog with no out-of-stock product | Such a test is skipped with a reason that says which data was missing. A skip is reported as "not verified", never as a pass, and a skipped P1 test makes the run incomplete |
| 5 | Data-isolation tests need two customers | Rule 4 of decision 1; a positive control (the owner reads the record with 200) is part of the same test, so a 404 cannot pass for the wrong reason |
| 6 | A database reset in the middle of a run fails tests for a reason that is not a defect | The start rule of decision 3; the run reads the admin record's `created_at` at the start and the end, and a changed value marks the run as invalid |

## 6. Departures from `CLAUDE.md` that I must decide

The AI may not change `CLAUDE.md`. These three rules of its section 7 cannot be followed to the letter with what task A7 found. Until I decide, the framework follows the "Proposed" column.

| # | `CLAUDE.md` says | Why it does not hold as written | Proposed wording |
| - | ----- | ----- | ----- |
| O-1 | "Login once. UI tests reuse a saved storage state from the auth setup project" (the brief, task B5: "auth setup that logs in once") | The saved state is dead after 300 seconds (C1), and a refresh by one worker breaks the others (C2) | "Log in through the form once, in the auth setup project. UI tests start from a stored login that is at most 200 seconds old: the saved state of the setup project, or a new API login of the worker. They do not log in through the form unless login is the thing being tested." |
| O-2 | "Never lock an account. Negative login tests use a wrong password at most once per account per run, or a non-existent user" | FR-AUTH-11 can only be tested by 3 wrong logins and a 4th login on one account (V08) | "Never lock or change an account the test did not create. Wrong passwords are sent only for a non-existent user or for a throwaway user the test created; the lock-out test (FR-AUTH-11) locks its own throwaway user." |
| O-3 | "Independent tests. Each test creates the data it needs through the API and removes it afterwards" | An order or a contact message cannot be removed (C12), and 1 order per test would pass the hourly budget of 30 orders: 17 cases only read an order or assert only their own change of it | "Each test creates the data it needs through the API and removes it afterwards. A record that cannot be removed (an order, a contact message) may be created once per test file and shared by the tests of that file that only read it, or that read its state right before they act and assert only their own change. No test depends on the result of another test or on run order." |
