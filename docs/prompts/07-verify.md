# Prompt 07 — Verify the open SRS items in the live app (task A7)

**Tool**: Claude Code with Playwright (browser and API client).

## Prompt 1 — plan and scripts

```
You are a tester. docs/01-srs.md v1.1 has 116 [verify] tags, 16 <TBD-A7>
values and 47 open questions. Answer as many as the live app allows.

Write two scripts in docs/evidence/tools/:
- verify-api.js: every question that the API can answer.
- verify-ui.js: every question that needs the browser. Log each API call the
  page makes the way the DevTools Network tab shows it (method, path, status,
  request body, response body) and take a screenshot per answer
  (docs/evidence/screens/a7-*.png).

Safety rules, in the header of each script:
- Write only to records the script creates: throwaway users with
  @example.com addresses, its own carts, one brand, orders and messages of
  the project account.
- An attempt to change someone else's record is aimed at a throwaway
  "victim" user, never at a demo account or at the project account.
- Forgot-password only for a throwaway user and for an unknown address.
- Delete what can be deleted at the end and print what could not be.
- Never print a password, a token or the account email. Generate throwaway
  passwords at run time.
- No load: 30 requests one after another for the timing check.

The scripts assert nothing. They record. I read the output and decide.
```

## Prompt 2 — follow-up runs

```
Read the output. For every result that is unexpected or was blocked by an
earlier step, write a follow-up check (verify-api-2.js, -3.js, -4.js,
verify-ui-2.js). Do not explain a surprise away: find the smallest request
that shows it again.
```

Follow-ups this produced: the age limits (where exactly), the order address
rule (why a valid order got 422), invoice isolation (skipped in run 1 because
the order failed), token rotation, order validation with an accepted address,
invoice PDF isolation, the registration form, paging, the quantity field.

## Prompt 3 — record and SRS v1.2

```
Write docs/evidence/a7-verification.md: one row per check with question,
SRS ID, what was done, exact result, evidence file, class.
Classes: Confirmed / SRS gap / Possible defect / Not checked. Give the rule
for each class. The classes are your draft; I confirm them.

Then produce docs/01-srs.md v1.2:
- Fill every <TBD-A7>. Remove a [verify] tag only where a check answered it.
- Possible defect: keep the expected behaviour in the requirement and add
  "Live: <what happens> (possible defect Dnn)". Do not change the requirement
  to match a defect.
- SRS gap: rewrite the requirement to what the app does.
- Give every difference a D number and a class. Keep the IDs.
- List what is still open and why.
After writing, check by script: 123 IDs, no duplicates, no <TBD-A7> left,
no banned words, every D and Q that is cited exists.
```

**Result**: 70 checks (V01 to V70), 34 screenshots, 7 output files; SRS v1.2
with 19 `[verify]` tags left in requirement rows (116 before), 51 differences
(34 possible defects, 14 SRS gaps, 2 explained, 1 documentation), 14 open
questions (47 before).

## Corrections made to the AI's work in this task

| What went wrong | How it was found | What was done |
| ----- | ----- | ----- |
| Run 1 printed login answers cut at 320 characters, so the token redaction (which looked for the closing quote) did not match and 10 cut-off tokens were in the output file | Reading the output file before committing | Tokens removed from the file; the scripts now redact before cutting and match any JWT-shaped text; a search of the repository found no token in any committed file |
| The script assumed a real address ("Dhaka, BD") is a valid billing address. The order was refused (422), so the whole invoice isolation block was skipped without an error | The output had no "second customer reads my invoice" lines | Run 2 found the rule (city and state must come from the postcode lookup, D33) and ran the isolation checks |
| The first draft aimed "another customer changes a user record" at the project account and tried the duplicate-email check with the admin's address | Review of the script before the first run | Both were moved to throwaway users before anything was sent |
| Browser run: the quantity field was typed into after clearing it, which gave "10" for a typed "0"; the registration used a postal code the form refuses; the last page was read before the list had loaded | Results that contradicted the screenshots | `verify-ui-2.js` repeats the three steps; the first results are not used |
| The browser script clicked "Confirm" twice by mistake | Two `POST /invoices` lines 36 ms apart in the network log | Kept as a finding: the UI and the API both accept a double order (D37) |
