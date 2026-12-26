# Prompt 19 — Defects of the buggy version (task B9)

Tool: Claude Code, model `claude-fable-5-2`; 5 sub-agents in parallel, 1 per area (login and account; catalog and product; cart and checkout; contact and admin; REST API).

The prompt of each sub-agent (the area and the file prefix differ):

```
Find real defects in the BUGGY version of the Toolshop demo app in the area <area>.
A defect counts only if it is reproduced twice on the buggy version AND the same
steps on the normal version give the result the requirement in docs/01-srs.md
asks for. Differences that the normal version also has (SRS section 7.1) do not
count. Use small Playwright scripts in the scratch folder; selectors and texts
only from docs/evidence/feature-inventory.md or from what is seen live.
Rules: never print or write a password, token or .env value; only throwaway
customers you register yourself; never change or delete a record you did not
create; keep the normal version light (no orders, no writes around the hourly
reset); do not edit project files, do not run git, do not run the test suite.
Deliver 2 to 3 confirmed defects, each as a file with: Title; SRS ID; Severity
with a reason; Environment; Preconditions; Steps to reproduce; Expected result
(quote the requirement); Actual result on the buggy version; Result of the same
steps on the normal version; Evidence (screenshot, or request and answers for
the API). Report also what you tried that was NOT a defect. Do not pad.
```

**Result**: 16 confirmed defects (3 Critical, 10 Major, 3 Minor) in `docs/defects/BUG-01.md` to `BUG-16.md`, with 12 screenshots and 4 request records in `docs/defects/evidence/`; summary in `docs/12-defect-summary.md`. The AI numbered them by severity after all 5 agents had finished.

**Checks**

| # | Check | Result |
| - | ----- | ----- |
| 1 | Every report has all 10 headings and an evidence file | 16 of 16 |
| 2 | Scan of the report and evidence text files for the 4 secret values of `.env` and for tokens | 0 hits |
| 3 | The screenshot of the admin page (BUG-13) | The email field is masked |
| 4 | Every SRS ID of the reports exists in `docs/01-srs.md` | 16 of 16 found |

**Where the AI was wrong or broke a rule**

| # | What happened | Correction |
| - | ----- | ----- |
| 1 | The first plan was to run the automated suite with `TARGET=buggy`. The buggy version is an older build (hash routes, numeric IDs, no cart API), so the suite cannot run against it | Defects were found by exploration scripts; the README says that the suite is for the normal version |
| 2 | 1 sub-agent first judged paging as missing on the buggy version, because the `data-test` attributes differ; the screenshot showed the control | Not reported as a defect |
| 3 | 2 sub-agents printed a short-lived login token into their own tool output (a throwaway customer of the buggy version; the demo admin of the normal version, valid 300 seconds). Nothing was written to a file | Both agents then masked tokens in their scripts; the files were scanned (check 2) |

**For me to do**: decide the severities; create the 16 GitHub Issues from the report files and add the links to `docs/12-defect-summary.md`.

**After the push (2026-12-27)**: on my instruction the AI created the 16 GitHub Issues (#1 to #16) from the report files, with the labels `bug` and `severity: critical`, `major` or `minor` (the drafted severity), and put the links into `docs/12-defect-summary.md` section 2 and into each report file. The severities stay a draft until I confirm them.
