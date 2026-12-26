# Prompt 05 — Data flow diagrams and ER model (task A5)

**Tool**: Claude Code.

```
You are a test architect. Write docs/03-data-model.md.

Inputs: docs/01-srs.md (v1.1), docs/02-architecture.md, the response schemas in
docs/evidence/openapi.json, and the keys of a real product, cart, invoice and
favourite read from the live API (read-only, my own records).

Sections:
1. DFD level 0 (Mermaid): the system as one process, external entities, flows.
2. DFD level 1: at least 5 processes and 4 data stores, including the two
   stores in the browser. Tables for processes (with endpoints and SRS IDs)
   and data stores (written by, read by, evidence).
3. ER diagram (Mermaid erDiagram): at least 6 entities with PK, FK and
   attributes. A table with keys, uniqueness and integrity rules, and a table
   with every cardinality and the evidence for it.
4. At least 10 test ideas, each derived from a key, a relationship or a flow,
   with SRS IDs and test level.

Rules:
- An attribute is listed only if it is in a schema or a live response.
- A relationship is listed only if a foreign-key field or a nested object shows it.
- Mark the rest [inferred] or [verify] and list the open questions.
- Do not invent a table or a column: the database cannot be seen.
```

**Result**: 7 processes, 8 data stores, 14 entities, 15 relationships, 18 test ideas, 6 open questions.
