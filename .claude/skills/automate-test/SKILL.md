---
name: automate-test
description: Turn test cases from docs/10-test-cases.csv into Playwright tests (UI or API) following the project framework. Use when asked to automate test cases or add Playwright tests.
---

# Automate test cases

Argument: test case IDs or an area, for example `TC-CART-001..006`.

## Inputs

- `docs/10-test-cases.csv` — the cases to automate
- `src/pages/`, `src/api/`, `src/fixtures/` — reuse what exists before adding anything
- `CLAUDE.md` section 7 — coding rules

## Steps

1. Read the cases. Group them by level (UI or API) and by page.
2. Check the live app for the locators and responses the cases need. Do not guess a `data-test` value.
3. Add missing locators or actions to the page object, or missing calls to the API client.
4. Write the tests in `tests/ui/<area>.spec.js` or `tests/api/<area>.spec.js`.
5. Run the new tests. For each one that passes, change the expected value once and confirm that it fails, then restore it.
6. Set the `Automated` column of the cases in the CSV to the spec file name.

## Rules

- Title format: `TC-CART-001 FR-CART-01 add a product to the cart @P1`.
- Arrange through the API, act through the level under test, assert on what the user or client can observe.
- Created data is removed in a fixture teardown, also when the test fails.
- `data-test` locators first, then role and name. No XPath, no hard waits.
- No assertions in page objects.
- A test that cannot pass because the app contradicts the SRS is not changed to pass: mark it `test.fail()` with the defect ID in a comment and report the defect.
- No credentials in code. Read them from `process.env` through `src/fixtures/env.js`.
