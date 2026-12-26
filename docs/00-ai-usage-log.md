# AI usage log

One row per task. Updated after every task.

- **Tool and model**: Claude Code (VS Code extension), model `claude-fable-5-2`, unless a row says otherwise.
- **Prompt file**: the saved prompt in `docs/prompts/`, so the step can be rerun with any AI tool.
- **Time saved**: my estimate, compared with doing the task by hand.

| Task | Tool and model | Prompt file | What the AI produced | What I changed | Time saved (estimate) |
| ----- | ----- | ----- | ----- | ----- | ----- |
| A1 Repo setup | Claude Code, claude-fable-5-2 | `docs/prompts/01-setup.md` | `CLAUDE.md`, reviewer agent `.claude/agents/qa-reviewer.md`, 5 skills in `.claude/skills/`, `.env.example`, `.gitignore`, `package.json`, both log files | Chose Toolshop, individual, JavaScript. The brief's OpenAPI URL (`/docs/api-docs.json`) returned 404; the spec was found at `/docs` and the rules file was corrected to say so | 45 min |
| A2 SRS v1.0 | Claude Code, claude-fable-5-2 | `docs/prompts/02-srs-area.md` | Exploration scripts (`docs/evidence/tools/`), 85 screenshots, `feature-inventory.md` with 14 UI/API/spec differences, SRS v1.0: 78 functional requirements in 8 areas, 20 API, 14 non-functional, 26 open questions | Caught that the AI's first API probe was wrong for 12 calls: it kept using a token after refreshing it, so "401" results were its own mistake, not the app's (re-run as `api-probe-run2.txt`). Had the email, TOTP key and other users' data masked in evidence. Kept "expected" behaviour in FR-AUTH-07, FR-CHK-04 and API-19 where the app does something else, tagged `[verify]`, instead of letting the AI copy the app's behaviour into the requirement | 4 h |
