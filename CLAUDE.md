# Toolshop QA Project — rules for the AI

This file is read at the start of every Claude Code session. Follow it over any general habit.

## 1. The application under test

| Item | Value |
| ----- | ----- |
| App | Toolshop (Practice Software Testing), an online tool shop demo by Testsmith |
| UI (normal version) | https://practicesoftwaretesting.com |
| API (normal version) | https://api.practicesoftwaretesting.com |
| OpenAPI spec | Saved copy: `docs/evidence/openapi.json` (downloaded from `https://api.practicesoftwaretesting.com/docs`) |
| UI (buggy version) | https://with-bugs.practicesoftwaretesting.com — defect hunting only (task B9) |
| API (buggy version) | https://api-with-bugs.practicesoftwaretesting.com |
| Front end | Angular single-page app; elements carry `data-test` attributes |
| Back end | REST API returning JSON, JWT bearer authentication |
| User classes | Guest, registered customer, admin |

The shared demo database is reset on a schedule and is used by other people. Anything a test creates may disappear, and anything it finds may have been changed by someone else.

## 2. The stack

- Playwright Test with **JavaScript** (CommonJS, `require`), Node 20+.
- `@axe-core/playwright` for accessibility checks.
- `dotenv` for configuration. All URLs and credentials come from `.env`.
- GitHub Actions for CI.

## 3. The three project rules

1. **The AI drafts, the human decides.** Never mark a review finding as decided on your own. Draft a recommendation; the human's decision and reason go in `docs/00-ai-review-log.md`.
2. **Everything traces to a requirement ID.** Every design element, scenario, test case, automated test and defect cites an SRS ID from `docs/01-srs.md` (for example `FR-AUTH-01`, `API-03`, `NFR-02`).
3. **No secrets in Git or in prompts.** Passwords and tokens live only in `.env`. Never print them, never paste them into a document, a prompt file, a commit message or a test title.

## 4. Never invent

- **Never invent endpoints, fields, status codes, validation rules, UI text or selectors.** Use only what is in `docs/evidence/openapi.json`, in `docs/evidence/feature-inventory.md`, or what you observed in the live app in this session.
- If something is not in those sources, either check it in the live app first, or write it down with the tag **`[verify]`** and add it to the open-questions list of the document you are editing.
- The OpenAPI spec is a claim, not the truth. When the live API behaves differently, record the difference as a "possible defect" or an "SRS gap"; do not silently pick one.
- Quote UI messages exactly as shown, inside double quotes.

## 5. Requirement and artefact IDs

| Artefact | ID format | Example |
| ----- | ----- | ----- |
| Functional requirement | `FR-<AREA>-nn` | `FR-CART-03` |
| API requirement | `API-nn` | `API-07` |
| Non-functional requirement | `NFR-nn` | `NFR-04` |
| Interface | `IF-nn` | `IF-01` |
| Test case | `TC-<AREA>-nnn` | `TC-AUTH-001` |
| Defect | `BUG-nn` | `BUG-03` |

Areas: `AUTH`, `CAT` (catalog), `PROD` (product details), `CART`, `CHK` (checkout), `ACC` (my account), `CON` (contact), `ADM` (admin).

IDs are never reused or renumbered. A removed requirement keeps its ID and is marked "Withdrawn" in the change history.

## 6. Writing rules for documents

- Acceptance criteria and expected results are pass/fail testable: exact messages, limits, states and status codes.
- Banned words in requirements and expected results: fast, easy, properly, correctly, user-friendly, appropriate, should work.
- Every number has a unit (characters, seconds, items, percent).
- Tables and Mermaid diagrams over long prose. Diagrams must match the endpoint table: no boxes for things that do not exist.
- Each document in `docs/` starts with a version and a change history table.

## 7. Coding rules for automation

- **Structure**: page objects in `src/pages/`, API client in `src/api/`, fixtures and test data builders in `src/fixtures/`, tests in `tests/ui/` and `tests/api/`.
- **Locators**, in order of preference: `data-test` attribute (`page.getByTestId`, configured as `data-test`), then role and accessible name, then label. Never XPath, never CSS class chains, never text that is likely to change.
- **No hard waits.** `page.waitForTimeout` is forbidden. Use web-first assertions (`await expect(locator).toBeVisible()`) or wait for a specific response.
- **Assertions live in tests, not in page objects.** Page objects expose locators and actions only.
- **Independent tests.** Each test creates the data it needs through the API and removes it afterwards. No test depends on another test or on run order.
- **Unique data.** Anything created uses a unique suffix (timestamp plus random) so parallel runs and other users cannot collide.
- **Own data only.** Never update or delete a record the test did not create. Never change the shared demo accounts.
- **Login once.** UI tests reuse a saved storage state from the auth setup project; they do not log in through the form unless login is the thing being tested.
- **Never lock an account.** Negative login tests use a wrong password at most once per account per run, or a non-existent user.
- **Test titles** carry the IDs and tags: `TC-AUTH-001 FR-AUTH-01 login with valid credentials @P1 @smoke`.
- **Never weaken an assertion to make a test pass.** If the app disagrees with the SRS, stop and report it as a possible defect.
- A new test must be shown to fail when the expected value is wrong before it is trusted.

## 8. Working agreements

- Plan before changing more than one file; say what will change and why.
- One task of the brief at a time; commit after each task with a message like `docs: A5 DFDs and ER model` or `test: B6 cart UI tests`.
- After every task, add a row to `docs/00-ai-usage-log.md` and save the prompt used in `docs/prompts/` (numbered in order).
- Reviews are done by the `qa-reviewer` agent in a fresh context, not by the author of the draft.
- Keep the AI's first draft in Git history before applying review changes, so the difference is visible.
