# Prompt 08 — Architecture decision records (task A8)

**Tool**: Claude Code.

```
You are a test architect. Write two ADRs.

docs/05-adr/0001-framework.md — which tool runs the UI tests, the API tests
and the accessibility checks. Compare exactly 3 options: Playwright Test,
Cypress, Selenium WebDriver with Mocha. One table, one row per criterion,
and every criterion names the requirement or brief task that makes it matter.

docs/05-adr/0002-test-data-and-auth.md — which accounts the tests use, how a
test gets a session, how test data is made and removed.

Inputs: docs/01-srs.md (v1.2), docs/evidence/a7-verification.md,
docs/04-interfaces.md, CLAUDE.md, the brief (tasks B5 to B8).

Rules:
- Each ADR: context, options, decision, reasons, consequences, options not
  chosen.
- A context fact is listed only with the check that showed it (V-number or
  evidence file).
- A statement about a tool that was not tried in this project is marked
  [doc]. A statement nobody checked is marked [verify].
- ADR 0002 must follow from these A7 facts: the token lives 300 seconds, a
  refresh kills the old token, two logins are independent, the cart ID is in
  sessionStorage, 3 failed logins lock an account, forgot password changes
  the password, the demo data changes and is reset, an order needs the
  address of the postcode lookup.
- Every consequence has a "what is done about it".
- No password, token or real email address in either file.
```

**Checks after the draft, and what they changed**

| # | Check | Result | Change |
| - | ----- | ----- | ----- |
| 1 | Every V-number and SRS ID cited was looked up in the source file | All exist. Two context facts cited the wrong source: "invoices and messages cannot be deleted" (it is the spec that has no delete operation) and "carts and favourites can be deleted" (shown in run 1, not in V61) | Sources corrected in C12 and C13 |
| 2 | The draft said the three engines were "installed and launched in task A1" | Nothing on file showed Firefox or WebKit had ever been started | Each engine was started and loaded the home page; output saved as `docs/evidence/a8-engines-output.txt`; the sentence now cites it. Linux CI stays `[verify]` until task B7 |
| 3 | The draft said "9 exploration and verification scripts" use Playwright | 6 of the 13 scripts load it | The number was removed |
| 4 | Banned words | "slow" was used for the demo | Replaced by the measured range, 520 to 2 240 ms per call |

**Result**: 2 ADRs. ADR 0001: 10 criteria, 3 options, 5 consequences, 3 open
points. ADR 0002: 13 context facts, 3 decisions (accounts, session, test
data), 5 consequences.

**Not checked by the AI**: the `[doc]` statements about Cypress and Selenium.
