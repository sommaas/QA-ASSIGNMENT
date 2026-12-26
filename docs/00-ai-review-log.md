# AI review log

Every AI review round is recorded here. The reviewer is the `qa-reviewer` agent (`.claude/agents/qa-reviewer.md`) run in a fresh context, so it does not see the reasoning of the AI that wrote the draft.

**How to read a round**

- **Finding**, **Severity**, **Evidence** and **Suggested fix** come from the reviewer, unchanged.
- **Decision** is mine: **Accepted** (applied as suggested), **Changed** (the problem is real, fixed in a different way) or **Rejected** (not applied).
- **Reason** says why, with the evidence or the trade-off.

**Totals** (updated after each round)

| Round | Artefact | Findings | Accepted | Changed | Rejected |
| ----- | ----- | ----- | ----- | ----- | ----- |
| SRS-R1 | `docs/01-srs.md` | – | – | – | – |
| DESIGN-R1 | `docs/02`–`06` | – | – | – | – |
| STRATEGY-R1 | `docs/07-qa-strategy.md` | – | – | – | – |
| PLAN-R1 | `docs/08-test-plan.md` | – | – | – | – |
| TC-R1 | `docs/10-test-cases.csv` | – | – | – | – |
| **Total** | | – | – | – | – |

Target from the brief: at least 40 findings in total, at least 8 rejected with a good reason.

---
