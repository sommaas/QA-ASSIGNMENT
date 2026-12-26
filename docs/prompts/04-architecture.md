# Prompt 04 — System design from the API spec (task A4)

**Tool**: Claude Code. **Mode**: plan first, then write.

```
You are a test architect. Write docs/02-architecture.md: the system as a tester
needs to see it. Black-box only.

Inputs: docs/01-srs.md (v1.1), docs/evidence/openapi.json,
docs/evidence/ui-dump-*.txt, docs/evidence/api-probe-run2.txt.

Before writing, check two facts in the live app and save the output as evidence:
where the browser stores the session and the cart, and whether two logins of
one account can be used at the same time.

Sections:
1. Context diagram (Mermaid): user classes, the UI, the API, and every outside
   system the app depends on. A table under it with the evidence for each box.
2. Container view: which screen calls which API group.
3. A table of ALL endpoints with method, path, tag, token needed, status codes
   and SRS IDs. Generate it from the spec with a script so nothing is typed by
   hand; the script must fail the check if an SRS ID in the mapping does not exist.
   Write "none" where no requirement asks for an endpoint.
4. Authentication and session flow (Mermaid sequence diagram) with a facts table.
5. Test seams: where a test can set up or observe state without the full UI.
6. At least 5 testability risks that are specific to this app, each with its
   evidence and a mitigation.

Rules:
- No box, arrow or endpoint without evidence. Mark what cannot be seen from
  outside as [inferred], and anything unchecked as [verify].
- Every element cites SRS IDs.
- List open questions at the end.
```

**Result**: 88 operations mapped (11 with no requirement), 11 test seams, 12 testability risks, 5 open questions.
