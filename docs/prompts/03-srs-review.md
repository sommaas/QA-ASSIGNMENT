# Prompt 03 — AI review of the SRS (task A3, round SRS-R1)

**Tool**: Claude Code. Also saved as the skill `.claude/skills/review-artifact/SKILL.md`.

## Step 1 — Review in a fresh context

Run the reviewer agent (`.claude/agents/qa-reviewer.md`). It gets the file and the round name only: no opinion, no list of expected findings.

```
You are acting as the qa-reviewer agent. Read .claude/agents/qa-reviewer.md in
full and follow it exactly.

Task: review round SRS-R1 of docs/01-srs.md (SRS v1.0 for the Toolshop demo shop).

Evidence to check claims against, all under docs/evidence/:
feature-inventory.md, openapi.json, api-probe-run1.txt, api-probe-run2.txt,
ui-dump-*.txt. Also read CLAUDE.md for the project rules.

Use the "Checklist — requirements (SRS)". Verify factual claims against the
evidence: exact messages, status codes, limits, counts, paths and methods.
Look for acceptance criteria that no evidence supports and that are not tagged
[verify], contradictions, wrong priorities, two behaviours in one requirement,
missing negative, boundary and unauthorised cases, and missing areas.

Return the table the agent file prescribes and save it unchanged to
docs/reviews/SRS-R1-raw.md. Do not pad. Do not decide anything.
```

## Step 2 — Check every finding before deciding

```
For each finding in docs/reviews/SRS-R1-raw.md:
1. Open the evidence the reviewer cites and confirm or refute the claim.
2. Recommend Accepted, Changed or Rejected with a one-sentence reason that
   names the evidence or the trade-off.
   - Rejected: the reviewer is wrong, out of scope, or the cost outweighs the value.
   - Changed: the problem is real but the fix differs from the suggested one.
3. Write the result to docs/reviews/SRS-R1-decisions.json and stop.
   I will read the recommendations and overrule where I disagree.
```

## Step 3 — Apply and log

```
Apply only the Accepted and Changed findings to docs/01-srs.md.
Never renumber an ID. Raise the version to 1.1 and add a change-history row.
Then run: node docs/evidence/tools/review-log.js SRS-R1
```

**Result**: 29 findings (3 Critical, 18 Major, 7 Minor, 1 Info): 18 accepted, 10 changed, 1 rejected. SRS v1.1.
