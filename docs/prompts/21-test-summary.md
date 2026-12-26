# Prompt 21 — Test summary and README (task B11)

Tool: Claude Code, model `claude-fable-5-2` (README first draft by a sub-agent)

```
Write docs/14-test-summary.md from these files only: docs/11-execution-report.md,
docs/12-defect-summary.md, docs/13-traceability.md, docs/01-srs.md section 7.1,
docs/10-test-cases.csv, docs/07-qa-strategy.md section 8 and the "Where the AI
was wrong" tables of docs/prompts/. Sections: summary, results of the 3 runs,
coverage (the chain requirement -> scenario -> case -> automated test, and what
was not done), the exit criteria X1 to X12 one by one with "met", "partly",
"no" or "open", open defects (normal version and buggy version), remaining
risks, the go or no-go recommendation by the rule of strategy 8.4, a reflection
with at least 5 places where the AI was wrong (each with how it was found and
the file that records it), open points for me. Do not invent a number: every
count comes from one of the files or from a script. The recommendation and the
severities are a draft; say so.
Then finish README.md: what the project is, how to run it, the results table,
the place for the video link.
```

**Result**: `docs/14-test-summary.md` v1.0 and `README.md`. Recommendation (draft): no-go for the normal version because of D40 and D44; no-go for the buggy version (3 critical defects). Exit criteria: 2 met (X9, X11 with another tool), 2 met for runs 2 and 3 (X5, X6), 2 partly (X1, X8), 3 not met (X2, X3, X4), 3 open (X7, X10, X12). Reflection: 10 places where the AI was wrong.

**Checks**

| # | Check | Result |
| - | ----- | ----- |
| 1 | The counts of section 3.2 against the CSV (one-off script: priority by column "Automated") | P1 78 Yes, 79 No; P2 9 Yes, 156 No; NFR 2 Yes, 16 No, 2 Manual; P3 16 Manual; 358 in total; column "Result" filled in 0 rows |
| 2 | The results of section 2 against `docs/11-execution-report.md` and `docs/13-traceability.md` | Same numbers |
| 3 | The banned words of `CLAUDE.md` section 6 searched in the summary | 0 hits |
| 4 | Secret scan of the staged files | 0 hits |

**Where the AI was wrong in this task**

| # | Mistake | Correction |
| - | ----- | ----- |
| 1 | The draft said the journey pays "with all 5 payment methods". The automated tests pay with "Cash on Delivery" only; TC-CHK-012 checks that 5 methods are offered | Sentence corrected after reading the test file |
| 2 | The draft said the 251 cases that are not automated are "ordered by priority" and that all 4 check scripts were tried with planted mistakes; neither was checked | Both statements cut down to what the prompt files record |
| 3 | The README draft of the sub-agent told the reader to run the suite with `TARGET=buggy` and named Node 20 as enough | Replaced: the suite is for the normal version; Node 22.12 or newer |
| 4 | The execution report draft said 17 WebKit tests passed before the failures of run 1; the result file has 16 without an unexpected failure (15 passed, 1 known defect) | Corrected from `run-1.json` |

**For me to do**: the open points of `docs/14-test-summary.md` section 9.
