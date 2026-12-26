# Prompt 15 — Automation framework (task B5)

Tool: Claude Code, model `claude-fable-5-2`, skill `automate-test`.

```
Build the Playwright framework of ADR 0001 and ADR 0002, at the minimum the brief
asks for: playwright.config.js (projects setup, api, chromium, firefox, webkit;
data-test as test ID attribute; reporters list, html, json), page objects in
src/pages (locators and actions only), an API client in src/api, fixtures and
test data builders in src/fixtures, and an auth setup that logs in once and
saves the storage state. All URLs and credentials come from .env. Test data is
created through the API with a unique suffix and deleted afterwards. No hard
waits, no XPath. Prove the framework with a few tests before writing the suite.
```

**Result**

| Part | File | What it does |
| ----- | ----- | ----- |
| Configuration | `playwright.config.js`, `src/fixtures/env.js` | 5 projects; Firefox and WebKit run the tests tagged `@P1` without `@chromium-only`; `TARGET=buggy` switches both URLs to the buggy version |
| API client | `src/api/client.js` | Requests with or without a token, login, throwaway customers, carts, orders; 1 resend when the connection is dropped |
| Fixtures | `src/fixtures/test.js`, `src/fixtures/data.js` | Tokens per worker (renewed before 200 seconds), throwaway customers deleted in teardown, a signed-in page, a cart placed in the browser, the mark for known defects |
| Page objects | `src/pages/*.js` (7 files) | Locators by `data-test` first; no assertion inside |
| Auth setup | `tests/ui/auth.setup.js` | Registers the project account again after a reset of the demo, logs in once through the form, saves `.auth/user.json` (ignored by Git) |

**Checks**

| # | Check | Result |
| - | ----- | ----- |
| 1 | `npx playwright test --project=api` with the first 50 API tests | 50 passed or failed as predicted by a known defect, after 2 corrections (below) |
| 2 | Search for `waitForTimeout`, XPath and `expect(` inside `src/pages` | 0 hits |
| 3 | Secret scan of the staged files | 0 values of `.env`, 0 tokens |

**Where the AI was wrong**

| # | Mistake | Correction |
| - | ----- | ----- |
| 1 | A dropped connection (`ECONNRESET`) failed a test although no assertion had failed | The client sends the request 1 more time when the connection is dropped |
| 2 | The helper that places a cart in the browser placed it again on every page load, so an ordered cart came back | The cart is placed once per tab |
| 3 | The first draft took the new user's ID from the response body of the register request after the page had left; the body was gone | The ID is read through the API |

**Open decision for me**: a stored login lives only 300 seconds in this app, so "login once" holds for the setup project and the first 200 seconds; later tests get a token through the API (ADR 0002, O-1).
