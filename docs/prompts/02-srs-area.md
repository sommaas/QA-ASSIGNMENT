# Prompt 02 — Feature inventory and SRS v1.0 (task A2)

**Tool**: Claude Code. Also saved as the skill `.claude/skills/srs-area/SKILL.md`.

## Step 1 — Explore the app and write the inventory

```
Explore the live Toolshop app as a guest, as my registered customer and as the
demo admin (read-only for admin: do not save, edit or delete anything).

Write Playwright scripts in docs/evidence/tools/ that, for every page:
- take a full-page screenshot into docs/evidence/screens/
- list every field (label, type, required, limits), button, link and message
- list every API call the page makes, with method and status

Also probe the API directly for status codes and exact error messages.

Rules:
- Use only my own account and data you create yourself. Clean up what you create.
- Never use a wrong password on a real account more than once.
- Mask my email, any secret key and other users' personal data in screenshots
  and text output. Never print a password or a token.

Then write docs/evidence/feature-inventory.md, one section per page, in this form:
  ## Page: Login
  - Fields / Actions / Messages seen / Roles / Screenshot
End with a table of every difference you saw between the UI, the API and the spec.
```

## Step 2 — Fill the SRS, one area per prompt

Run once for each area: `Registration and login`, `Product catalog`, `Product details`, `Cart`, `Checkout`, `My account`, `Contact`, `Administration`.

```
You are a senior business analyst writing an SRS for testers.

Inputs: docs/evidence/feature-inventory.md, docs/evidence/openapi.json
and the screenshots in docs/evidence/screens/.

Fill section 3 of docs/01-srs.md for ONE area only: <area>.

Rules:
- One behaviour per requirement. IDs: FR-<AREA>-01, 02 ...
- Priority P1 (must work), P2 (important) or P3 (nice to have)
- Acceptance criteria must be pass/fail testable: exact messages,
  limits and states. Never "fast", "user-friendly" or "properly".
- Include negative and boundary behaviour (empty, too long, wrong format,
  duplicate, unauthorised).
- Fill the Source column. If something is not in my inputs,
  write Source = Assumption and add [verify].
- Do not invent endpoints, fields or messages.
```

## Step 3 — Sections 4 and 5

```
Same rules. Fill section 4 (API requirements, IDs API-01 ...) from
docs/evidence/openapi.json and docs/evidence/api-probe-run2.txt.
Where the live answer differs from the spec, state the expected behaviour,
tag it [verify] and name the difference.

Then fill section 5 (non-functional requirements, IDs NFR-01 ...).
Every NFR needs a number or a pass/fail check in the Measure column.
Cover performance, security, accessibility, compatibility, localisation,
reliability and data integrity.

Finally list every [verify] item in section 6 with the reason it is open.
```

## Step 4 — Self-check

```
Check docs/01-srs.md and report, do not fix silently:
- IDs unique; every requirement has a priority and a source
- no vague words (fast, easy, properly, user-friendly, correctly)
- every number has a unit
- every Assumption is tagged [verify] and listed in section 6
- P1 requirements cover register → login → browse → cart → checkout → invoice
- counts: at least 40 functional in 6 areas, 10 API, 10 non-functional
```

**Result**: 78 functional requirements in 8 areas, 20 API requirements, 14 non-functional requirements, 26 open questions.
