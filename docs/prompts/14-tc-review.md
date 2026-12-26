# Prompt 14 — Review of the test cases, round TC-R1 (task B4)

Tool: Claude Code, model `claude-fable-5-2`; reviewer: the `qa-reviewer` agent in a fresh context (it did not write the cases and cannot edit them).

```
Artefact to review: docs/10-test-cases.csv (first version, 352 test cases; its models are in docs/10-test-design.md). Round name: TC-R1. Repository root: d:\Development\QA_project.

Look for: duplicate cases, missing negative cases for P1 requirements, vague or untestable expected results, and expected results that do not match the SRS (docs/01-srs.md). Report the 12 to 15 findings that matter most, not more.

Save the report to docs/reviews/TC-R1-raw.md under the same short header style as docs/reviews/PLAN-R1-raw.md (artefact, reviewer, date 2026-12-26, prompt file docs/prompts/14-tc-review.md). The findings table must be the only table in the file whose rows start with a bare number, and no cell may contain the pipe character except as the column separator.

In your final message, return the full findings table and the summary line.
```

**Result**: 15 findings (3 Critical, 7 Major, 5 Minor) in `docs/reviews/TC-R1-raw.md`. Drafted decisions: 10 accepted, 5 changed, 0 rejected (`docs/reviews/TC-R1-decisions.json`, `docs/00-ai-review-log.md`). The CSV went from 352 to 358 cases: 8 added, 2 withdrawn as duplicates, 51 changed.

**Checks**

| # | Check | Result |
| - | ----- | ----- |
| 1 | `node docs/evidence/tools/trace-check.js` after the changes | All checks passed; 358 cases; 42 of 42 P1 requirements and 34 of 34 possible defects have a case |
| 2 | `node docs/evidence/tools/feature-check.js` | All checks passed; 218 scenarios |
| 3 | Finding 13: the tags of the axe rule `label` in the installed axe-core | The rule has the tag `wcag2a`, as the reviewer supposed; the 2 label cases stay for another reason (see the decision) |

**Where the AI (as author of the cases) was wrong**

| # | Mistake found by the review | Correction |
| - | ----- | ----- |
| 1 | The 2 PDF cases could pass or fail without reaching the owner check, because a new invoice has no PDF yet | Precondition: an invoice whose PDF status is "COMPLETED" |
| 2 | The role case used the token issued before the change of role | New login and a read of the role by the admin |
| 3 | 11 cases counted the invoices of an account that other workers use at the same time | A unique street per test instead of a count |
| 4 | The victim of 3 destructive requests was the project account | A throwaway victim |
| 5 | 7 expected results could be met by a wrong app ("contains 8", "is not …") | A rule that can fail, with `[verify]` where no text exists |

**Where the reviewer was not followed**: the parts of findings 4, 9, 13, 14 and 15 named in the decisions (no invented status set, no extra undeletable messages, NFR-09 keeps its own cases).
