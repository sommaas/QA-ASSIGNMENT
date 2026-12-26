# Prompt 06 — Interfaces and integration points (task A6)

**Tool**: Claude Code.

```
You are a test architect. Write docs/04-interfaces.md.

Inputs: docs/01-srs.md (v1.1), docs/02-architecture.md (endpoint table and
test seams), docs/evidence/openapi.json (request bodies, parameters, response
schemas), docs/evidence/api-probe-run2.txt and the ui-dump files (what was
seen live).

Write at least 15 interfaces, IDs IF-01, IF-02, ... Group endpoints that
exchange the same data. Include the two browser stores as one interface.

For each interface, one table with exactly these rows:
Operation(s) | Auth | Request | Response | Errors | Contract tests | SRS IDs

Rules:
- A field, status or message is listed only if it is in the spec or was seen
  live. Say which: "seen" or "spec [verify]".
- Where the spec and the live answer differ, show both and cite the D-number.
- Contract tests check form (status, keys, types, error shape), 3 to 5 per
  interface, each one pass/fail.
- Tests that write use only records the test creates. Forgot-password only
  with an unknown email or a throwaway account.
- No interface for things that are out of scope in SRS 1.2; list them once.
- After writing, check that every cited SRS ID exists and list every P1
  requirement that no interface cites.
- End with the open questions for task A7.
```

**Follow-up after the check**: 5 P1 requirements were cited by no interface
(FR-AUTH-14, FR-ADM-01, FR-CHK-01, FR-CHK-02, FR-CHK-03). They are screen
rules. Asked for a table that names the interface each one rests on, instead
of forcing them into an API interface.

**Result**: 22 interfaces, 9 open questions, 101 SRS IDs cited, 0 unknown IDs.
