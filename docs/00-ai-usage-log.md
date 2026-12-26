# AI usage log

One row per task. Updated after every task.

- **Tool and model**: Claude Code (VS Code extension), model `claude-fable-5-2`, unless a row says otherwise.
- **Prompt file**: the saved prompt in `docs/prompts/`, so the step can be rerun with any AI tool.
- **Time saved**: my estimate, compared with doing the task by hand.

| Task | Tool and model | Prompt file | What the AI produced | What I changed | Time saved (estimate) |
| ----- | ----- | ----- | ----- | ----- | ----- |
| A1 Repo setup | Claude Code, claude-fable-5-2 | `docs/prompts/01-setup.md` | `CLAUDE.md`, reviewer agent `.claude/agents/qa-reviewer.md`, 5 skills in `.claude/skills/`, `.env.example`, `.gitignore`, `package.json`, both log files | Chose Toolshop, individual, JavaScript. The brief's OpenAPI URL (`/docs/api-docs.json`) returned 404; the spec was found at `/docs` and the rules file was corrected to say so | 45 min |
