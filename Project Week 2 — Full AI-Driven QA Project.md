# **Project Week 2 — Full AI-Driven QA Project**

## **1\. Overview**

You will run a complete AI-driven QA project on a real web app with a UI and a REST API: requirements, system design, QA strategy, test plan, acceptance criteria, test cases, automation, execution and reporting. It covers everything from

| Item | Rule |
| ----- | ----- |
| Team | Individual, or a pair (pairs deliver 1.5× the automated test count) |
| Deadline | Set by the instructor in the class group |
| App | One of the apps in the next section. TicketTrail is not allowed: we built it together in class |
| AI tool | Any one of Claude Code, GitHub Copilot Chat, ChatGPT or OpenAI Codex |
| Language | Playwright with JavaScript or TypeScript (Python \+ pytest allowed if you ask first) |
| Submission | One public GitHub repository \+ a 5-minute demo video |

### **The three rules of this project**

1. The AI drafts, you decide. Every AI output must be checked by you. Your decisions and reasons go in `docs/00-ai-review-log.md`.  
2. Everything traces to a requirement ID. Every design element, test case, automated test and bug report cites an SRS ID.  
3. No secrets in Git or in prompts. Passwords live only in `.env`, which is never committed.

### **Short names used in this brief**

Every abbreviation in this brief is explained here. Come back to this table whenever a task uses a term you don't know.

| Short name | Full name | What it means in this project |
| ----- | ----- | ----- |
| SRS | Software Requirements Specification | The document listing everything the app must do and how well; file `docs/01-srs.md` |
| FR | Functional Requirement | What the app does, e.g. FR-AUTH-01 “A user can log in with email and password” |
| NFR | Non-Functional Requirement | How well the app works: speed, security, accessibility, browser support. Always needs a number or pass/fail check, e.g. “search returns in under 2 s” |
| API | Application Programming Interface | The back-end the UI talks to; you test it directly with requests and responses |
| UI | User Interface | The screens a user clicks on in the browser |
| P1 / P2 / P3 | Priority 1 / Priority 2 / Priority 3 | P1 \= must work for release, P2 \= important, P3 \= nice to have |
| \[verify\] | — | A tag meaning “the AI was not sure; a human must check this in the real app” |
| DFD | Data Flow Diagram | A picture of how data moves between users, processes and data stores (level 0 \= whole system, level 1 \= main processes) |
| ER / ERD | Entity–Relationship (Diagram) | A picture of the data objects (User, Order, Product) and how they relate (1 : N, N : M) |
| PK / FK | Primary Key / Foreign Key | PK \= the unique ID of a record; FK \= a field pointing to another record's PK |
| IF-xx | Interface ID | Our ID for each interface or integration point, e.g. IF-01 \= login |
| ADR | Architecture Decision Record | A short file recording one technical decision: options, choice and why, folder `docs/05-adr/` |
| AC | Acceptance Criteria | The conditions that prove a requirement works, written as Given / When / Then |
| BDD | Behaviour-Driven Development | Writing behaviour as Given / When / Then scenarios in `.feature` files (Gherkin format) |
| TC | Test Case | One test with ID, steps, data and expected result, e.g. TC-AUTH-001 |
| EP | Equivalence Partitioning | Test design technique: split inputs into groups that behave the same and test one value per group |
| BVA | Boundary Value Analysis | Test design technique: test at and around limits, e.g. 7, 8 and 9 characters for an 8-character minimum |
| RTM | Requirements Traceability Matrix | The table linking each requirement to its scenarios, test cases, automated tests and status; file `docs/13-traceability.md` |
| POM | Page Object Model | Automation pattern: one class per page holding its locators and actions |
| E2E | End-to-End | A test of a full user journey, e.g. log in → add to cart → checkout |
| CI | Continuous Integration | Tests run automatically on every push, here with GitHub Actions |
| CRUD | Create, Read, Update, Delete | The four basic operations on data, e.g. on contacts or products |
| a11y | Accessibility (11 letters between “a” and “y”) | Making the app usable for people with disabilities; tested with axe |
| axe | axe-core | A free tool that scans a page for accessibility problems |
| k6 | — | A free tool for performance and load testing (bonus task) |
| SRS-R1, DESIGN-R1, STRATEGY-R1, TC-R1 | Review round names | Labels for each AI review round in `docs/00-ai-review-log.md` |

## **2\. Choose your application**

Pick one. Both have a UI and an API, so you can check what the screen shows against what the API returns.

### **Option A — Toolshop (recommended)**

### **Option B — Contact List App**

|  | Option A — Toolshop | Option B — Contact List App |
| ----- | ----- | ----- |
| What it is | Online tool shop: products, categories, cart, checkout, user account, admin | Contact manager: sign up, log in, add/edit/delete contacts |
| UI | practicesoftwaretesting.com | thinking-tester-contact-list.herokuapp.com |
| API docs | OpenAPI spec: [https\://api.practicesoftwaretesting.com/docs/api-docs.json](https://api.practicesoftwaretesting.com/docs/api-docs.json) | Postman documentation |
| Why choose it | Several versions exist, including a deliberately buggy one: great for finding real defects | Smaller app; no OpenAPI file, so you model the API yourself |
| Scale | Bigger: more modules, roles and flows | Smaller: you must go deeper on each feature |

**Notes**

* Option A: test the normal version for automation; use the buggy version for the defect-hunting bonus.  
* Option B: the site says its database is purged from time to time, so your tests must create their own data.  
* Use your own registered account in automation. Never change or delete other people's data.

## **3\. Your AI tool**

Any of the four tools is fine. The ideas from class are the same; only the file names change. Wherever a task says “rules file”, “reusable prompt” or “reviewer”, use your tool's version from this table.

| Idea from class | Claude Code | GitHub Copilot Chat (VS Code) | OpenAI Codex | ChatGPT |
| ----- | ----- | ----- | ----- | ----- |
| Rules file the AI always reads | `CLAUDE.md` | `.github/copilot-instructions.md` or `AGENTS.md` | `AGENTS.md` | Project instructions in a ChatGPT Project; also save them as `AGENTS.md` in the repo |
| Reusable prompt / skill | `.claude/skills/<name>/SKILL.md` | `.github/prompts/<name>.prompt.md` | `.agents/skills/<name>/SKILL.md` | Save it in `docs/prompts/` and paste it |
| Reviewer with its own role | `.claude/agents/<name>.md` | `.github/agents/<name>.md` | A separate session with the reviewer prompt | A separate chat with the reviewer prompt |
| Plan before changing files | Plan Mode (Shift+Tab) | Ask: “plan only, do not edit files” | Ask: “plan only, do not edit files” | Every answer is a plan; you apply it |
| Can it run tests? | Yes, in your terminal | Yes, in agent mode | Yes | No: you run them and paste results back |

Sources: Copilot customization cheat sheet, VS Code custom instructions, Codex customization.

Same for everyone, whatever the tool: keep every important prompt as a file in `docs/prompts/`, numbered in order (01-srs.md, 02-srs-review.md ...). That way a reviewer can rerun your project with any AI.

## **4\. Part A — Design and strategy (Class 1\)**

Part A has 10 tasks. Do them in order: each task uses the files from the one before. Minimums are for Option A (Toolshop); Option B numbers are in brackets.

| \# | Task | Deliverable | Minimum to pass | Hours |
| ----- | ----- | ----- | ----- | ----- |
| A1 | Set up the repo, rules file, reviewer and reusable prompts | Rules file for your tool, reviewer file, `.env.example`, `.gitignore`, `docs/00-ai-usage-log.md`, `docs/00-ai-review-log.md` | Rules file covers app, stack, coding rules, “never invent endpoints”; 3+ reusable prompts | 1 |
| A2 | AI writes the SRS from the live app and API docs | `docs/01-srs.md` v1.0 | 40 \[25\] functional reqs in 6 \[4\] areas, 10 \[8\] API reqs, 10 NFRs; every req has ID, P1–P3 and testable acceptance criteria | 2 |
| A3 | AI reviews the SRS; you decide | `docs/01-srs.md` v1.1, `docs/00-ai-review-log.md` (SRS-R1) | 10+ findings, each Accepted/Changed/Rejected with a reason; change history in the SRS | 1 |
| A4 | System design from the API spec | `docs/02-architecture.md` | Context diagram, table of ALL endpoints with SRS IDs, auth flow, test seams, 5+ testability risks | 1.5 |
| A5 | Data flow diagrams and ER model | `docs/03-data-model.md` | Level-0 and level-1 DFD (5+ processes, 4+ data stores), ER diagram with 6 \[3\] entities, keys and cardinalities, 10 test ideas | 2 |
| A6 | Interfaces and integration points | `docs/04-interfaces.md` | 15 \[8\] interfaces (IF-xx), each with request, response, auth, error cases, contract tests, SRS IDs | 1.5 |
| A7 | Verify the AI's work in the live app | Screenshots in `docs/evidence/`, `docs/01-srs.md` v1.2 | 10+ \[verify\] items checked with DevTools; differences logged as “possible defect” or “SRS gap” | 1.5 |
| A8 | Architecture plan (plan first, then approve) | `docs/05-adr/0001-framework.md`, `docs/05-adr/0002-test-data-and-auth.md` | ADR 1 \= framework choice with 3 options; ADR 2 \= test data and auth strategy | 1 |
| A9 | Design compliance review against the SRS | `docs/06-compliance-review.md` | Every P1 requirement: Compliant/Partial/Missing/Conflict \+ your action; a list of design parts no requirement asks for; logged as DESIGN-R1 | 1.5 |
| A10 | QA strategy: AI draft, AI review, your v2 | `docs/07-qa-strategy.md` v2 | Risk table (impact × likelihood, P1–P3, SRS IDs), test mix, measurable entry/exit criteria; 8+ review findings decided | 2 |

### **Tips for Part A**

* Tell the AI to mark anything it is not sure about with \[verify\]. A design with zero \[verify\] tags usually means the AI guessed silently.  
* Keep the AI's first draft. In the review log, show what you changed and why: that is where your marks come from.  
* Commit after every task, with a message like `docs: A5 DFDs and ER model`.

### **How to build the SRS (task A2), step by step**

**Step 1 — Explore the app yourself (45 min).**

Use the app as each user type: guest, registered user, and admin if your app has one. For every page, write down what you can do, every field and its rules, every message you see, and every button.

Save it as `docs/evidence/feature-inventory.md`:

```
## Page: Login
- Fields: email (required), password (required, masked)
- Actions: Login, link to Register, link to Forgot password
- Messages seen: "Invalid email or password" (wrong password)
- Roles: guest
- Screenshot: evidence/login-error.png
```

Take screenshots of every page and every error message into `docs/evidence/`.

**Step 2 — Put the API documentation in your repo (10 min).**

Most AI tools work better with a file than with a link.

* Option A (Toolshop): `curl -o docs/evidence/openapi.json https://api.practicesoftwaretesting.com/docs/api-docs.json`  
* Option B (Contact List): open the Postman documentation and copy each endpoint (method, path, body, responses) into `docs/evidence/api-notes.md`.

**Step 3 — Create the SRS skeleton (10 min).**

Create `docs/01-srs.md` with these headings, so the AI fills a structure you chose:

```
# <App> — Software Requirements Specification v1.0

## Change history
| Version | Date | Change | Source |

## 1. Introduction (purpose, scope in/out, glossary, references)

## 2. Overall description (user classes, environment, constraints, assumptions)

## 3. Functional requirements (one table per area)
| ID | Requirement | Priority | Acceptance criteria | Source |

## 4. API requirements

## 5. Non-functional requirements
| ID | Category | Requirement | Measure |

## 6. Open questions
```

The Source column says where each requirement came from: Screen: Login, API: POST /users/login or Assumption. Every Assumption must also be marked \[verify\].

**Step 4 — Let the AI fill it in, one area at a time (40 min).**

Do not ask for the whole SRS in one prompt; long answers get vague. Give the area list first, then fill one area per prompt. This prompt works in Claude Code, Copilot Chat and Codex (they read the files directly). In ChatGPT, upload the three evidence files first.

```
You are a senior business analyst writing an SRS for testers.

Inputs: docs/evidence/feature-inventory.md, docs/evidence/openapi.json
(or api-notes.md) and the screenshots in docs/evidence/.

Fill section 3 of docs/01-srs.md for ONE area only: <Login and registration>.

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

Repeat for every area. For Toolshop, the areas could be: registration and login, product catalog (browse, search, filter, sort), product details, cart, checkout, my account (profile, orders), contact form, and admin. Then use the same rules to fill sections 4 (API, from the spec) and 5 (non-functional, with a number for every measure).

**Step 5 — Self-check before the AI review (15 min).**

Go through the SRS once yourself:

* Every requirement has a unique ID, a priority and a Source  
* No acceptance criterion uses vague words (fast, easy, properly, user-friendly)  
* Every number has a unit (characters, seconds, items)  
* Every Assumption is marked \[verify\] and listed in section 6  
* P1 requirements cover the main journey from start to finish  
* You meet the minimum count for your option (40 \[25\] functional, 10 \[8\] API, 10 NFRs)

Save your area prompts in `docs/prompts/` and log the tool and model in `docs/00-ai-usage-log.md`.

Commit: `docs: A2 SRS v1.0`.

Then go to A3: the AI reviews your SRS and you decide on each finding.

## **5\. Part B — Test plan, acceptance criteria and execution (Class 2\)**

Part B has 11 tasks. It starts from your Part A files: the SRS, design and QA strategy v2.

| \# | Task | Deliverable | Minimum to pass | Hours |
| ----- | ----- | ----- | ----- | ----- |
| B1 | AI-generated test plan | `docs/08-test-plan.md` | Scope, approach, test levels, environments, schedule, roles, risks and mitigations, entry/exit/suspension criteria, deliverables; reviewed once by AI and decided by you | 2 |
| B2 | Acceptance criteria with AI | `docs/09-acceptance/*.feature` | Given/When/Then for every P1 and P2 requirement: 30 \[20\] scenarios, each tagged with its SRS ID, including negative and boundary cases | 2 |
| B3 | Test cases using test design techniques | `docs/10-test-cases.csv` (or `.xlsx`) | 80 \[50\] cases with ID, SRS ID, preconditions, steps, test data, expected result, priority, type; at least one set each from equivalence partitioning, boundary values, decision table and state transition | 3 |
| B4 | AI review of your test cases | `docs/00-ai-review-log.md` (TC-R1) | 10+ findings decided: duplicates, missing negatives, vague expected results | 1 |
| B5 | Automation framework | `src/`, `playwright.config.js` | Page Objects, API client, auth setup that logs in once, test data created and cleaned up via API, config from `.env` | 2 |
| B6 | Automated tests | `tests/ui/`, `tests/api/` | 40 \[25\] UI \+ 30 \[20\] API tests; 1+ full end-to-end journey; 1+ data-isolation test; 1+ accessibility smoke test (axe); P1 UI tests pass on Chromium, Firefox and WebKit | 5 |
| B7 | Continuous integration | `.github/workflows/tests.yml` | Tests run on every push; HTML report uploaded as an artifact; credentials in GitHub Secrets | 1 |
| B8 | Execution and flaky-test analysis | `docs/11-execution-report.md` | Full suite run 3 times; pass/fail per SRS ID; every flaky test explained and fixed or quarantined | 1.5 |
| B9 | Defect reports | GitHub Issues \+ `docs/12-defect-summary.md` | 5+ real defects (Option A: use the buggy version) with SRS ID, severity, steps, expected vs actual, screenshot or trace; the summary lists them with issue links | 1.5 |
| B10 | Traceability matrix | `docs/13-traceability.md` | Every requirement → acceptance scenario → test cases → automated test → status; 100% of P1 covered | 1 |
| B11 | Test summary report and demo | `docs/14-test-summary.md`, 5-minute video link in README | Results, coverage, open defects, risks, go/no-go recommendation; a reflection section: 5+ places where the AI was wrong and how you caught it | 2 |

### **Tips for Part B**

* Generate acceptance criteria from the SRS, test cases from the acceptance criteria, and automated tests from the test cases, so the chain stays traceable.  
* An AI-written test that passes the first time still needs a check: break the app or the data on purpose and confirm the test fails.  
* Never weaken an assertion just to make a test pass. A failing test may be a real defect: report it.

## **6\. Repository structure and AI evidence**

Your repo must look like this. File names in angle brackets depend on your AI tool.

```
<your-project>/
├── README.md                         # setup, how to run, tool used, video link
├── <rules file>                      # CLAUDE.md / .github/copilot-instructions.md / AGENTS.md
├── <reviewer + reusable prompts folder for your tool>
├── .env.example
├── .gitignore
├── playwright.config.js
├── package.json
├── .github/
│   └── workflows/
│       └── tests.yml
├── docs/
│   ├── 00-ai-usage-log.md            # A1 → updated after every task
│   ├── 00-ai-review-log.md           # A1 → every review round
│   ├── 01-srs.md                     # A2, A3, A7
│   ├── 02-architecture.md            # A4
│   ├── 03-data-model.md              # A5 (DFDs + ER model)
│   ├── 04-interfaces.md              # A6
│   ├── 05-adr/                       # A8 (0001-framework.md, 0002-test-data-and-auth.md)
│   ├── 06-compliance-review.md       # A9
│   ├── 07-qa-strategy.md             # A10
│   ├── 08-test-plan.md               # B1
│   ├── 09-acceptance/                # B2 (*.feature)
│   ├── 10-test-cases.csv             # B3
│   ├── 11-execution-report.md         # B8
│   ├── 12-defect-summary.md           # B9
│   ├── 13-traceability.md             # B10
│   ├── 14-test-summary.md             # B11
│   ├── prompts/                      # 01-* .md …
│   └── evidence/                     # DevTools screenshots, traces
├── src/
│   ├── pages/
│   ├── api/
│   └── fixtures/
└── tests/
    ├── ui/
    └── api/
```

### **AI evidence (required, 15% of the grade)**

1. `docs/00-ai-usage-log.md`: one row per task: Task \| Tool and model \| Prompt file \| What the AI produced \| What you changed \| Time saved (your estimate).  
2. `docs/00-ai-review-log.md`: every review round (SRS-R1, DESIGN-R1, STRATEGY-R1, TC-R1): Finding \| Severity \| Decision \| Reason. At least 40 findings across all rounds, with at least 8 rejected and a good reason for each.  
3. Git history: at least one commit per task (21+ commits). One giant final commit scores zero for this item.  
4. Reflection (in `docs/14-test-summary.md`): 5+ concrete examples where the AI was wrong, invented something or missed a risk, and how you found out.

## **7\. Grading rubric (100 marks)**

Marks reward judgement, not volume: a smaller set of correct, traceable work beats a large pile of unchecked AI output.

| Area | Tasks | Marks | Full marks when |
| ----- | ----- | ----- | ----- |
| Requirements | A2, A3, A7 | 8 | Every requirement is testable; review decisions are reasoned; live-app differences logged |
| System design | A4, A5, A6 | 10 | Diagrams match the real app and API; interfaces have contract tests; no unchecked guesses |
| Architecture and compliance | A8, A9 | 6 | ADRs compare real options; every P1 requirement has a compliance status and action |
| QA strategy | A10 | 6 | Risks are specific to the app; exit criteria are measurable |
| Test plan and acceptance criteria | B1, B2 | 11 | Plan is complete; scenarios cover negative and boundary cases and cite SRS IDs |
| Test cases | B3, B4 | 7 | All four design techniques used correctly; review findings decided |
| Automation | B5, B6 | 15 | Tests are stable, independent, clean up their data, use good locators and fail when the app is broken |
| CI and execution | B7, B8 | 5 | Green pipeline with report artifact; flaky tests explained |
| Defects | B9 | 4 | Reproducible reports with evidence and severity |
| Traceability and reporting | B10, B11 | 8 | 100% P1 coverage shown; clear go/no-go recommendation |
| AI evidence | Logs, commits, reflection | 15 | Prompts saved, 40+ decided findings, honest reflection with real examples |
| Demo and repo quality | Video, README | 5 | Someone else can clone, set up and run in 10 minutes |
| **Total** |  | **100** |  |

**Automatic deductions:**

* A password or token in Git (−20)  
* Tests that pass against a broken app (−10)  
* Copying another student's repo or the class TicketTrail project (0 for the project)

## **8\. Submission checklist**

* Public GitHub repo link posted in the class group  
* README: app chosen, AI tool and model, setup steps, how to run, video link  
* All 21 tasks (A1–A10, B1–B11) have their deliverable in the repo  
* No `.env`, password or token anywhere in the Git history  
* CI pipeline is green on the last commit  
* Traceability matrix shows 100% P1 coverage  
* `docs/prompts/`, `docs/00-ai-usage-log.md` and `docs/00-ai-review-log.md` filled in  
* 5-minute video: repo tour, one requirement traced end to end, tests running, one defect

