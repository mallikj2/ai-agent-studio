# AI Agent Studio — Combined Design Draft

**Status:** v2 working draft for review; no studio application has been built.  
**Date:** 2026-12-20  
**Owner's goal:** A product or business analyst can guide delivery of a web app from requirements, with the studio making decisions, risks, work, and evidence visible. The owner supervises delivery and technical specialists review work when risk requires it.  
**Source:** Our paper walkthroughs and constitution, reconciled with `AI_AGENT_STUDIO_DESIGN_update.md` (the "source record"). This draft is the product-level view; it does not replace the source record. Where they disagree on schemas, formats, or stage-graph details, the source record governs. Where they disagree on pilot scope or sequencing, this draft governs. Section 13 lists every change from v1 of this draft.

## 1. Product thesis

AI Agent Studio is a **local-first product delivery system** around existing coding agents. It receives briefs or existing code; shapes and clarifies requirements; plans, designs, builds, tests, and reviews bounded milestones; and tracks changes, release, and maintenance.

The studio owns **project state, decisions, permissions, evidence, and the user interface**. Agents propose and perform assigned work. Deterministic software enforces states, budgets, dependencies, and approvals. A generated app has its own repository, infrastructure, credentials, and operating lifecycle, separate from the studio.

The product supports diverse web applications through **composable capabilities**. It does not claim that any agent can deliver every app without human judgment or defects. Its claims are scoped to observed evidence.

Each project has two distinct success claims: **delivery acceptance** (the app meets the approved specification) and **business outcome** (the app helps achieve its intended purpose). The second claim requires measurement after real use; passing tests alone cannot establish it.

**Business context:** the owner runs a one-person, agent-amplified company with fixed-price milestones and maintenance retainers, so process overhead is measured against project margin (section 8).

### Intended users

| User | Initial role |
| --- | --- |
| Owner/supervisor | Operates the pilot, approves scope and release, reviews technical and business risks |
| BA/product operator | Later guides intake, answers business questions, reviews previews and outcomes |
| Client/subject expert | Supplies content, policies, access, and acceptance decisions |
| Technical/domain reviewer | Reviews architecture, security, payments, privacy, or other high-risk work |

One person may fill several human roles, but the approval record identifies which role they used. Role names map to the source record: Owner/supervisor = Supervisor, BA/product operator = Operator, Client/subject expert = Client, Technical/domain reviewer = Tech reviewer. Roles are data, not code: a role is the set of gates it can approve.

## 2. Constitution: rules for every project and pack

1. Preserve original sources. Distinguish client statements, verified observations, agent inferences, defaults, and human decisions.
2. Give every important decision an owner and record its rationale and version. An agent cannot approve its own output.
3. Pin work to exact input versions. A later change does not silently alter an in-flight or accepted result.
4. Treat unknown, assumed, deferred, decided, and rejected as distinct states.
5. Give each agent run a bounded task, permitted tools, workspace, outputs, budget, and stop condition.
6. Enforce authority in studio code and runtime permissions. Documents, pack files, tools, and agent text are untrusted inputs, not permission grants.
7. Link an acceptance claim to the requirement, observed result, test or review evidence, code revision, and approver.
8. Handle a changed requirement through impact analysis and a new approved baseline. Retain relevant decision history under a defined retention policy.
9. Scale process to project size **without** waiving required risk controls. Project weight (small, medium, large) sets default ceremony; risk rules can raise it and always override skip votes.
10. Keep deliverables portable: code, specifications, decisions, tests, and operating instructions must remain useful outside the studio.
11. Allow manual continuation if the studio UI or agent provider is unavailable.
12. Distinguish the cost of *building* an app from the cost of *operating* it.
13. Define the business outcome and measurement plan at intake, then compare actual results with the baseline after release.
14. State precisely which archetype and capability combinations have been demonstrated; do not turn recognition of a brief into a claim of proven delivery.
15. When layers conflict, authority runs: client evidence, owner decision, risk rules and fit checks, capability, archetype, studio baseline. Safety does not lose a tie to convenience.
16. Every gate and role must be removable. Review them quarterly and remove any that caught nothing in about 20 runs; some scaffolding only compensates for today's model weaknesses.

### Claims and states

| Object | States and meaning |
| --- | --- |
| Requirement | Captured → Draft → Ready for a named milestone → Approved baseline → Superseded/withdrawn |
| Milestone | Proposed → Ready → In progress → Awaiting review → Accepted, or Changes requested/Invalidated |
| Release | Candidate → Ready for release review → Approved for the exact candidate → Released → Operating/Rolled back/Retired |

Lifecycle, verification result, and freshness are separate dimensions. “Approved but stale” is possible. **Proposed**, **implemented**, **tested**, **accepted**, and **operating** must never be used interchangeably. Readiness is scoped to a milestone or release claim, not an opaque project percentage.

## 3. Intake and capability composition

The first project screen accepts a short idea, a requirements file, discovery notes, or an existing repository. The user selects a **primary project type** for navigation, then adds other archetypes and capabilities. “Help me choose” proposes a profile with reasons. The Shaper cross-checks every selection against the source and flags novel or contradictory needs.

An archetype is a **preset** of capability references, starter questions, and suggested delivery slices; it is not a hard boundary. Capabilities add domain questions, artifacts, checks, and specialist skills. Context overlays (for example, health information, children, or regulated data) add risk and review conditions without pretending to be product features. Stack adapters specify how a chosen technology is built and tested.

**Terminology.** This draft uses the source record's terms: *capability* (reusable building block), *archetype* (preset that references capabilities), *context module* (a capability that adds data classes and risk rules but no features), and *stack adapter*. "Pack" is only an informal umbrella for any of these versioned units.

### Candidate project types

1. Marketing/content site with CMS
2. Internal admin tool or dashboard
3. Multi-tenant SaaS with subscriptions
4. E-commerce
5. Two-sided marketplace and payouts
6. Booking and scheduling
7. Workflow and approvals
8. Real-time chat or collaboration
9. Reporting and BI
10. Public API or integration service
11. AI-powered application, including RAG and LLM features

These can combine. The studio must test **intersections**, such as marketplace × booking × payout, and SaaS × RAG × tenant permissions. An app with a capability not yet supported by a mature pack can enter a research/proof-of-concept path with an explicit readiness limit; the studio should not label it production-proven.

### Capability coverage ledger (deferred)

**Deferred to Level 2 or later.** Until the pilot shows a need, module status (Draft, Tested, Trusted) and each module's evals are the only coverage record. The description below is the intended shape if it is built.

The studio keeps a coverage ledger for each pack and important combination. It distinguishes **brief detection**, **specification**, **implementation**, **combination verification**, and **operating history**. Each demonstrated level points to reference projects, scenarios, evidence, limitations, and the pack version tested. A project can use an unproven combination with an explicit research path and review; the UI cannot claim that combination is already production-proven. Coverage is specific to the tested context, not a universal guarantee.

### Pack contract

Each capability, archetype, or context module (a "pack") defines its purpose, triggering evidence, variants, questions, required artifacts, related packs, risk conditions, role skills, verification scenarios, human gates, version, and reference evaluations. Packs move through Draft → Tested → Trusted, with the evidence and scope of that designation visible. *Tested* means detection evals pass and a reference run succeeds; *Trusted* means used on a real project without escaped defects in its area. New packs may be cloned, authored, or agent-drafted, but must pass review and evaluation before normal use. A pack cannot weaken universal permission or evidence rules. Projects pin pack versions.

## 4. Delivery lifecycle

The BA-facing journey is:

**Intake → Pick project type/capabilities → Shape ↔ Clarify → Spec → Design/Architecture → Plan → Test design → Build → Verify and demo → Release → Maintain.**

Stages may overlap, repeat, or reorder. A small site may need fewer reviews; modernization of an existing Java app may start with code archaeology and characterization tests before a new spec. Stage prerequisites and approvals remain explicit. A general stage-graph engine is a **later candidate**, to be justified by the manual pilot.

Each project has a **weight** (small, medium, large) that sets default ceremony. A 10-page marketing site must not carry the full pipeline. Archetypes and capabilities can vote to skip or add stages; risk mandates always beat skip votes, and a skipped stage leaves a not-applicable record (who, why, which vote).

### Stage outputs

| Stage | Output and gate |
| --- | --- |
| Intake/fit | Original source, goal, users, data sensitivity, existing systems, early fit/risk assessment, and outcome contract; owner reviews |
| Shape | Capability profile, journeys, provisional states and data flows, novel needs, assumptions, exclusions; owner reviews |
| Clarify | Ranked questions with answerer, consequence, blocking milestone, and due point; human answers |
| Spec | Versioned requirements, rules, acceptance examples, nonfunctional targets, interaction contracts, exclusions and deferrals; product owner approves |
| Design/architecture | Prototype, content, accessibility, data/permission model, integrations, system-of-record map, threat and operating considerations; appropriate reviewers approve |
| Plan/test design | Bounded milestones, dependencies, verification methods, budgets, initial checks; owner approves |
| Build | Code change for one milestone with run log, tests, and demo instructions |
| Verify/demo | Independent checks, browser scenarios, findings, evidence, known limits; product and technical reviewers accept as required |
| Release/maintain | Exact release candidate, deployment and smoke results, rollback, handoff, monitoring, support, incidents, and change requests |

### Outcome contract

At intake, record the intended business outcome, current baseline (or how to establish one), measurable indicator, data source, owner, expected review date, and plausible external influences. If a baseline is unavailable, mark it unknown rather than inventing one. For example, a clinic might measure weekly scheduling calls and no-show rate before and after launch. The release review establishes that agreed behavior works; a later outcome review evaluates whether the clinic's goal was achieved. The latter may generate a change request without retroactively changing the release acceptance. For the pilot, keep this to four fields (outcome, baseline or "unknown", indicator, review date); the outcome-review screen is deferred.

### Interaction contract

For capability boundaries, record the event, source of truth, timing, duplicate/retry behavior, failure path, derived state, reconciliation owner, and test scenarios. Examples: Booking ↔ Payment, Job completion ↔ Payout, Tenant access ↔ RAG retrieval, CMS publication ↔ Search index. Treat this as a template inside the relevant capability, alongside lifecycle (state machine) templates, not as a separate core concept.

### Feedback loops

- **Defect/rework:** Same approved scope; fix and reverify, with bounded retries.
- **Requirement change:** Propose change; show affected rules, screens, code, tests, milestones, cost and schedule; obtain approval for a new baseline; reverify affected results.
- **Incident/learning:** Post-release findings enter the same record and may improve reusable pack evaluations.

## 5. Workers and authority

| Mechanism | Appropriate work |
| --- | --- |
| Script/workflow code | IDs, state transitions, trace links, budget limits, deterministic checks, build/test execution |
| Skill | Repeatable judgment procedure and output format, such as threat modeling or booking failure analysis |
| Agent role | Bounded job with context, tools, permissions, and accountable output |
| Human role | Business policy, scope, acceptance, technical/domain review, external actions and release |

Roles follow the source record: **Shaper, Spec Writer, Designer, Architect, Test Author, Builder, Critic, Verifier, and Scribe**, with a Scout activated on demand for research, novelty, and code archaeology. Security, payments, accessibility, migration, and archetype specialists are skills loaded into these roles, not extra agents. These are roles/skills, not necessarily separate simultaneous agents or paid models; in the pilot they are role prompts. Verifier work is mostly scripts (browser tests, eval runners, parity diffs). At small weight, Shaper + Spec Writer and Designer + Architect may run as one; **Test Author/Builder and Builder/Critic are never fused**. The orchestrator is deterministic software; it does not ask an LLM to grant access or approve a gate.

The Test Author turns approved criteria into failing tests; the Builder makes them pass and **cannot edit tests or acceptance criteria** (it can propose a change as a ticket). The Builder may add ordinary unit tests for its own code, kept separate from acceptance tests. Held-out verification cases are invisible to the Builder. A Critic with fresh context reviews specs and diffs. A different model is preferred to avoid shared blind spots; in the pilot, using the owner's second tool as Critic is cheap and preferred over self-review.

Agent outputs include proposals, sources, assumptions, unresolved questions, observed tool/test results, and limitations. Self-reported confidence may help route review but never substitutes for evidence. Runs stop on blockers, budget limits, repeated failures, or a material upstream change; partial work stays inspectable.

Run safeguards carried from the source record:

- Agents communicate only through artifacts. Each run gets a context pack (linked artifacts, stack rules, checklists) and nothing else, so runs are replayable and models swappable.
- Client documents are untrusted data, tagged as data and never instructions. Runs are sandboxed with no secrets by default and limited network access.
- Every run returns a standard envelope: result as proposals, assumptions, unsure-about, blocking questions, sources, and confidence per section. Low confidence or any blocking question routes to a human.
- Failure handling: stuck detection halts and escalates; retry once with fresh context, then escalate; a budget breach is a hard stop with partial work saved on a branch; after two Critic rejections a human decides.
- Approval quality: reviewers see the delta since last approval, not the whole artifact, and very fast approvals are flagged as possible rubber-stamping.
- Corrections capture: log each human edit to an agent output with a reason tag (wrong assumption, missed requirement, style) to find weak spots.

## 6. BA-facing experience

**Build order:** the first UI is a thin layer over the decision inbox and trace matrix. The other screens below are candidates until the pilot shows which are used.

| Screen | Primary question answered |
| --- | --- |
| Projects/overview | What needs my attention now, and what can proceed? |
| New project | What did I say, what was inferred, and what remains unknown? |
| Project type picker | Which building blocks are needed, and why? |
| Decision inbox | What decision do I own, what does it affect, and what happens if I defer? |
| Requirements | What was agreed, by whom, from which source, and in which version? |
| Design | How will users experience normal, empty, error, and boundary flows? |
| Milestones/agent activity | What is being worked on, from which approved inputs, and why did a run stop? |
| Review room | Can I try the behavior and see proof for each criterion? |
| Change center | What changes, what becomes stale, and what are the cost/schedule implications? |
| Release/handoff | What exact candidate is approved, what remains risky, and who operates it? |
| Outcome review | After real use, did the app help achieve the intended business result? |
| Archetype manager | How is a new pack drafted, tested, approved, and versioned? |

The overview shows at most a few prioritized actions; the inbox holds all questions grouped into blocking now, coming next, assigned to others, and deferred. Duplicate questions are consolidated without losing their different consequences. Users see business vocabulary first and technical detail on demand. Review uses interactive scenarios, plain-language deltas, and supporting test evidence.

Feedback is classified as **defect against approved scope**, **clarification**, or **new requirement**. “Not sure” asks an analyst to propose a classification. Clients do not log into the studio. For the pilot, questions go out as a plain email or one-page link with defaults pre-filled, and approvals bind to an exact version through a signed link or reply. Whether higher-risk approvals need stronger authentication is settled before real client use (open decision 6).

## 7. Conceptual records and evidence

| Family | Key records |
| --- | --- |
| Project | Project, people/roles, capability manifest, stack components, outcome contract |
| Product truth | Source, requirement/version, rule, question/answer, decision, assumption, exclusion, deferred item |
| Design/plan | Journey, prototype, state model, interaction contract, permission matrix, milestone, dependency, risk |
| Execution | Agent task/run, context/version references, tool and approval events, code/PR reference, budget usage |
| Evidence | Verification case and method, observed result, reviewer finding, exception, acceptance |
| Delivery | Release candidate, deployment, handoff, incident, support change, outcome observation |

Relationships should answer: **source → requirement → criterion → design/code → verification → evidence → approval**. Each accepted result is tied to exact versions. Verification may be executable, statistical/eval-based, fixture-based, parity-based, or subjective with a named reviewer. For AI apps, record prompt/model/retrieval versions, representative and adversarial eval cases, citations/groundedness, latency, and cost per request.

**Decision carried from the source record:** versioned Markdown/YAML files in git are the source of truth for specifications, packs, and code, and any database is a derived index (plus append-only run and approval records if needed). Level 1 uses files only. What remains unproven is whether files stay pleasant at around 500 artifacts, which a derived index is expected to solve; test this after the pilot. The invariant is a reliable export and manual continuation path. Retention/deletion rules differ for decision history, client documents, personal data, logs, and evidence.

Artifacts are versioned and editable; records (agent runs, approvals, evidence) are append-only; code is an external reference, not an artifact. IDs are never reused, and withdrawn or superseded items stay readable.

## 8. Risk, fit, and economic model

Risk is based on **conditions and combinations**, not solely the industry name: money movement, accounts and authorization, cross-tenant data, health/personal information, third-party scraping, migrations, real-time collaboration, and AI access to private content. Packs can add checks; they cannot remove baseline safeguards. A fit check can recommend research, external review, reduced scope, or declining a project. Fit conditions are an editable list, for example: holding or moving others' funds, storing health records, scraping third-party sites against their terms, regulated or safety-critical domains, and heavy native or hardware work.

Each project has separate estimates for **studio delivery effort/usage** and **generated app operating costs**. Early proposal mode can draft scope, assumptions, exclusions, questions, milestones, and a conditional price/time range; the owner reviews it before any client commitment. **Ceremony budget:** non-build agent runs plus owner review time, capped at about 25% of project price and tracked per project. This is a hypothesis to measure, not a universal rule; if a small project exceeds it, its weight settings are wrong.

**Legal and commercial:** before the first paid client project, spend an hour with a lawyer on AI-assisted development, IP ownership, data handling, liability, and NDAs, and check any freelance-platform AI-disclosure rules.

For the first pilot, use the existing ChatGPT Plus/Codex allowance, free local tools, synthetic/anonymized data, and no automatic purchase of credits. The local studio's future direct agent integration and commercial eligibility must be checked against the chosen sign-in/runtime terms at implementation time. Keep a thin provider adapter, but do not build several adapters before one workflow works.

## 9. Evidence from paper walkthroughs

| Case | What the model had to discover |
| --- | --- |
| Clinic booking + deposit + reminders | Authoritative calendar, patient identity, late payment, cancellation and communication policy, sensitive data/vendor review |
| Booking marketplace + payout | Independent booking/job/payment/payout states, post-payout dispute, fee/loss owner, reconciliation |
| Multi-tenant AI knowledge app | Tenant and document permission inheritance into chunks, caches, citations, history and reports; abstention/evals; cost and retention |
| Busy BA project | Overview must prioritize a few actions while the inbox retains all decisions; assigning a question is not resolving it |
| Brownfield modernization (from companion design record) | Characterize existing behavior and trace source code before claiming a new approved spec |
| Competitor price scraping + dashboard | Legal/terms-of-service fit check, recorded fixtures, maintenance as a deliverable, slicing by data source |
| 10-page law-firm site | Full pipeline would erase margin: project weight, subjective design approval, client content dependencies, handover |

Paper scenarios are design probes, **not production proof**. Future evaluations must include ambiguous, contradictory, hostile, scanned, multilingual, and changed-after-approval inputs.

## 10. Adoption path

| Level | Capability | Evidence to advance |
| --- | --- | --- |
| 0 | Plain Markdown templates and checklists | A person can complete the workflow manually |
| 1 — pilot | Stable IDs, links, trace-matrix script, reviewed role prompts (including Test Author and Critic) | A real anonymized small project yields a proposal, useful scope and decisions, and one verified milestone; review time and rework are measured |
| 2 | Capabilities and archetypes as config; thin review UI over the decision inbox and trace matrix | Repeated use shows which questions, risks, and screens are reused and reduce missed decisions |
| 3 | Derived stage graph, change propagation, automated run orchestration | Multiple projects and changes justify the complexity; regression cases pass |

The pilot begins at **Level 1**, before building the full studio app. Compare against a similar “plain agent plus spec” workflow where practical. Track first-pass acceptance, missed questions, rework, owner review time, agent usage, escaped defects, and estimate accuracy. The **first deliverable is the proposal generator**: run Shape on the brief (a 3-line brief, notes, or a call transcript) to produce scope, assumptions, exclusions, questions, a conditional price/time range, and milestones, followed by one working, reviewed milestone. Client interaction is simulated by plain email with pre-filled defaults, with the owner or a consenting stand-in playing the client. Plant one contradiction in the brief and make one change request after spec approval, so the clarify and change-impact flows are tested. Aim for an early preview (walking skeleton) by the first milestone; production deployment is not mandatory for it.

The pilot also tests the **BA experience**. Give a product-oriented participant a brief and observe whether they can correct a false inference, understand and answer a decision, identify the effect of a change, and accept or reject a milestone from scenarios and evidence without the owner translating technical terms. Record confusion, missed decisions, time spent, and interventions. A successful agent run does not establish that the studio is usable by its intended operator.

## 11. Open decisions

**Block the pilot**

1. Select an actual small, real, anonymized pilot brief or existing project that represents work the studio should eventually support. Decide who anonymizes it.
2. Set measurable pilot success numbers (first-pass acceptance, rework loops, missed questions, owner review time, ceremony overhead against the 25% hypothesis, estimate accuracy) and a time/usage ceiling. Decide the baseline: two comparable slices of one project, or accept that one project gives qualitative insight only. Also define stop criteria: what result would make you simplify or abandon the approach (for example, ceremony overhead well above 25% with no fewer missed questions than the baseline).
3. Write the pilot's four-field outcome note, if the pilot may reach real use.
4. Decide which second tool acts as Critic and who runs each role prompt.

**Before client use or multi-user access**

5. Define approval powers per role. Proposed default from the source record: operators approve low-risk gates; scope and price, architecture, high-risk tiers, and release escalate to the supervisor.
6. Decide the authenticated approval method for higher-risk client approvals.
7. Set retention, deletion, backup, and restore behavior before ingesting real client material.
8. Complete the legal review and check the provider sign-in/runtime terms for commercial use of the chosen agent tooling.

**After the pilot**

9. Choose the studio stack and agent integration (Spring Boot backend is a natural candidate; React versus HTMX is open).
10. Test whether file-based artifacts stay usable at realistic scale and whether a derived index fixes it.
11. Validate pack detection and composition against a diverse reference corpus, including brownfield, hybrid, and hostile inputs.
12. Revisit numeric thresholds (about 35 questions per project, ceremony share, quarterly gate review, 70% archetype overlap lint) using measured data.
13. Decide which concepts to keep, defer, or cut: fingerprints, parity specs, surfaces, merging assumption/out-of-scope/deferred into one type, coverage ledger, outcome-review screen.
14. Test whether a BA can read three dimensions per row (lifecycle, verification, freshness) and plain-language threshold criteria.

## 12. Current boundary

This draft authorizes no studio application, contact with real clients, deployment, payment integration, or use of real client data. It does allow pilot materials: Markdown templates, role prompts, and small scripts for IDs and the trace matrix (Level 1). The next paper decision is to write the pilot charter: brief, baseline comparison, expected artifacts, success numbers, and review rubric. Implementation format and vendor integration remain provisional until the pilot shows the need.

## 13. Changes from v1 of this draft

| Topic | v1 draft | v2 decision |
| --- | --- | --- |
| Roles | Test Author merged into Builder; Critic and Verifier merged | Source roster restored; Test Author/Builder and Builder/Critic never fused |
| Terminology | "Pack" with Draft / Trial-tested / Proven | Source terms (capability, archetype, context module); "pack" informal; Draft / Tested / Trusted |
| Storage | Split described as unproven | Files in git as source of truth is a decided bet; database is a derived index |
| Adoption levels | Level 2 = local UI and registry | Level 2 = capabilities, archetypes, thin review UI; Level 3 = engine |
| First deliverable | Proposal draft "may be" first | Proposal generator is the first deliverable |
| Client approval | Authenticated confirmation | Email or signed link for the pilot; stronger method decided before real client use |
| Project weight | Missing | Restored (rule 9, section 4) |
| Ceremony budget | Number only | Defined: non-build agent runs plus owner review time, about 25% of price |
| Safeguards | Thinned | Authority order, run safeguards, rubber-stamp detection, corrections capture, quarterly gate review restored |
| Legal and fit conditions | Dropped | Restored in section 8 |
| Coverage ledger | Core feature | Deferred to Level 2 or later |
| Outcome contract | Core concept with review screen | Four-field intake note; review screen deferred |
| Interaction contract | Core concept | Capability template |
| UI | 12 screens listed | Thin first layer; others are candidates |
| Pilot client contact | Unclear against the no-client-contact boundary | Simulated by the owner or a consenting stand-in; real client contact stays gated |
| Open decisions | 12 mixed items | 14 items split by when they must be settled |
