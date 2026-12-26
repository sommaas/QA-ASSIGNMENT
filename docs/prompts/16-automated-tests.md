# Prompt 16 — Automated tests (task B6)

Tool: Claude Code, model `claude-fable-5-2`, skill `automate-test`; 2 sub-agents for the "shown to fail" proofs.

```
Automate test cases of docs/10-test-cases.csv with the framework of task B5, at
the minimum of the brief: at least 40 UI tests and 30 API tests, 1 end-to-end
journey, 1 data-isolation test, 1 accessibility smoke with axe, and the P1 UI
tests on Chromium, Firefox and WebKit. Every P1 requirement gets at least 1
automated test. Titles carry the test case ID, the SRS IDs and the tags.
Follow CLAUDE.md section 7: data-test locators, no hard waits, data through the
API with unique names and clean-up, own data only, never lock an account.
Where the live app breaks a criterion of the SRS, do not weaken the assertion:
mark the test with knownDefect(...) right before the failing assertion and
record the difference. Then show for every test that it fails when the
expected value is wrong (mutated copies, never the real files).
```

**Result**

| Item | Value |
| ----- | ----- |
| API tests | 49 in 6 files (`tests/api/`) |
| UI tests | 40 in 7 files (`tests/ui/`), 34 of them tagged `@P1` for Firefox and WebKit |
| End-to-end journey | TC-CHK-027: login, search, product, cart, 4 checkout steps, invoice list; on the 3 engines |
| Data isolation | TC-ACC-032, TC-ACC-033, TC-ACC-036 (tag `@isolation`): customer B against the records of another customer |
| Accessibility smoke | TC-CAT-049 (Home), TC-AUTH-070 (Login) with axe-core, WCAG 2.1 A and AA |
| P1 requirements with an automated test | 42 of 42 |
| Tests marked as known defect of the normal version | 7: TC-AUTH-019 (D2), TC-CAT-027 (D18), TC-ADM-029 (D44), TC-ADM-043 (D40), TC-AUTH-062 (D52), TC-CAT-049 and TC-AUTH-070 (D53) |
| Shown to fail | `docs/evidence/shown-to-fail-api.md`, `docs/evidence/shown-to-fail-ui.md`; column "Shown to fail" of the CSV |

**New differences found by the tests** (recorded in SRS v1.5, section 7.1)

| ID | Difference | Requirement |
| ----- | ----- | ----- |
| D52 | "Sign out" sends no logout request; the previous token still answers 200 | FR-AUTH-12 |
| D53 | axe reports serious and critical violations on Home and Login | NFR-08 |

**Where the AI was wrong**

| # | Mistake | How it was found | Correction |
| - | ----- | ----- | ----- |
| 1 | The SRS criterion "the previous token gets 401 after sign out" (FR-AUTH-12) was written in task A2 and never checked live | TC-AUTH-062 failed; a look at the requests showed no logout call | The criterion stays; the difference is possible defect D52 and the test is marked |
| 2 | TC-CHK-025 asserted "0 cart lines" right after opening the page; that is true for any page that has not loaded yet, so the assertion could not fail | The next assertion (cart badge) failed and showed that the cart was still there | The test first waits for the app to empty the cart, then checks the reloaded page |
| 3 | Every test ordered the first product of the list. After about 30 orders in 1 hour the product was out of stock and 2 Firefox tests failed | Screenshot of the failed test: "Out of stock" | Tests that place an order pick a product in stock at random |
| 4 | The address at checkout step 3 was typed before the app had loaded the profile; the app then emptied the 3 typed fields | Screenshot: street, city and state filled, the 3 typed fields empty | The page object types again when the fields were emptied |
| 5 | TC-CAT-005 read the product names before the search result had replaced the list | The test failed with a name of the old list | The test compares the list with the answer of the search request |
| 6 | TC-ACC-036 used the project account as the victim of PUT, PATCH and DELETE | Review TC-R1 finding 4 and a 422 in the first run | A throwaway victim |
| 7 | The first accessibility tests would have been green only by lowering the rule set | Not done: the 3 violated rules are recorded as D53 | Tests marked as known defect |

**Still to decide by me**: S-1 (how known failures are marked: `test.fail()` through `knownDefect` is used), O-1, O-2, O-3 of the test plan.
