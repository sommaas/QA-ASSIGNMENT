# Prompt 01 — Repository setup (task A1)

**Tool**: Claude Code. **Mode**: plan first, then apply.

```
Read "Project Week 2 — Full AI-Driven QA Project.md".

Decisions: Option A (Toolshop), individual, Playwright with JavaScript.

Set up the repository for task A1. Plan first, then create:

1. CLAUDE.md — the rules file. It must cover: the app and its URLs, the stack,
   coding rules for the automation, the three project rules, and an explicit
   "never invent endpoints, fields, messages or selectors" rule with the
   [verify] tag for anything not in the evidence.
2. .claude/agents/qa-reviewer.md — a read-only reviewer with its own role.
   It reports findings with severity and evidence. It never edits and never
   decides.
3. At least 3 reusable prompts as skills in .claude/skills/:
   srs-area, review-artifact, acceptance-criteria, test-cases, automate-test.
4. .env.example (no real values), .gitignore (.env, node_modules,
   Playwright output, saved auth state).
5. docs/00-ai-usage-log.md and docs/00-ai-review-log.md with their headers.
6. package.json with @playwright/test, @axe-core/playwright and dotenv.

Download the OpenAPI spec to docs/evidence/openapi.json and tell me if the
URL in the brief does not work.

Do not put any password in any file except .env.
```

**Result**: see the A1 row in `docs/00-ai-usage-log.md`.
