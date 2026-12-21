# AI Agent Studio - Combined Design Draft

**Status:** Working draft for review; no studio application has been built.  
**Date:** 2026-12-20  
**Owner's goal:** A product or business analyst can guide delivery of a web app from requirements, with the studio making decisions, risks, work, and evidence visible. The owner supervises delivery and technical specialists review work when risk requires it.  
**Source:** Our paper walkthroughs and constitution, reconciled with `AI_AGENT_STUDIO_DESIGN_update.md`. This is a new draft, not a replacement for that source.

## 1. Product thesis

AI Agent Studio is a **local-first product delivery system** around existing coding agents. It receives briefs or existing code; shapes and clarifies requirements; plans, designs, builds, tests, and reviews bounded milestones; and tracks changes, release, and maintenance.

The studio owns **project state, decisions, permissions, evidence, and the user interface**. Agents propose and perform assigned work. Deterministic software enforces states, budgets, dependencies, and approvals. A generated app has its own repository, infrastructure, credentials, and operating lifecycle, separate from the studio.

The product supports diverse web applications through **composable capabilities**. It does not claim that any agent can deliver every app without human judgment or defects. Its claims are scoped to observed evidence.

Each project has two distinct success claims: **delivery acceptance** (the app meets the approved specification) and **business outcome** (the app helps achieve its intended purpose). The second claim requires measurement after real use; passing tests alone cannot establish it.

### Intended users

| User | Initial role |
| --- | --- |
| Owner/supervisor | Operates the pilot, approves scope and release, reviews technical and business risks |
| BA/product operator | Later guides intake, answers business questions, reviews previews and outcomes |
| Client/subject expert | Supplies content, policies, access, and acceptance decisions |
| Technical/domain reviewer | Reviews architecture, security, payments, privacy, or other high-risk work |

One person may fill several human roles, but the approval record identifies which role they used.

## 2. Constitution: rules for every project and pack

1. Preserve original sources. Distinguish client statements, verified observations, agent inferences, defaults, and human decisions.
2. Give every important decision an owner and record its rationale and version. An agent cannot approve its own output.
3. Pin work to exact input versions. A later change does not silently alter an in-flight or accepted result.
4. Treat unknown, assumed, deferred, decided, and rejected as distinct states.
5. Give each agent run a bounded task, permitted tools, workspace, outputs, budget, and stop condition.
6. Enforce authority in studio code and runtime permissions. Documents, pack files, tools, and agent text are untrusted inputs, not permission grants.
7. Link an acceptance claim to the requirement, observed result, test or review evidence, code revision, and approver.
8. Handle a changed requirement through impact analysis and a new approved baseline. Retain relevant decision history under a defined retention policy.
9. Scale process to project size **without** waiving required risk controls.
10. Keep deliverables portable: code, specifications, decisions, tests, and operating instructions must remain useful outside the studio.
11. Allow manual continuation if the studio UI or agent provider is unavailable.
12. Distinguish the cost of *building* an app from the cost of *operating* it.
13. Define the business outcome and measurement plan at intake, then compare actual results with the baseline after release.
14. State precisely which archetype and capability combinations have been demonstrated; do not turn recognition of a brief into a claim of proven delivery.

### Claims and states

| Object | States and meaning |
| --- | --- |
| Requirement | Captured  Draft  Ready for a named milestone  Approved baseline  Superseded/withdrawn |
| Milestone | Proposed  Ready  In progress  Awaiting review  Accepted, or Changes requested/Invalidated |
| Release | Candidate  Ready for release review  Approved for the exact candidate  Released  Operating/Rolled back/Retired |

Lifecycle, verification result, and freshness are separate dimensions. "Approved but stale" is possible. **Proposed**, **implemented**, **tested**, **accepted**, and **operating** must never be used interchangeably. Readiness is scoped to a milestone or release claim, not an opaque project percentage.

## 3. Intake and capability composition

The first project screen accepts a short idea, a requirements file, discovery notes, or an existing repository. The user selects a **primary project type** for navigation, then adds other archetypes and capabilities. "Help me choose" proposes a profile with reasons. The Shaper cross-checks every selection against the source and flags novel or contradictory needs.

An archetype is a **preset** of capability references, starter questions, and suggested delivery slices; it is not a hard boundary. Capabilities add domain questions, artifacts, checks, and specialist skills. Context overlays (for example, health information, children, or regulated data) add risk and review conditions without pretending to be product features. Stack adapters specify how a chosen technology is built and tested.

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

These can combine. The studio must test **intersections**, such as marketplace x booking x payout, and SaaS x RAG x tenant permissions. An app with a capability not yet supported by a mature pack can enter a research/proof-of-concept path with an explicit readiness limit; the studio should not label it production-proven.

### Capability coverage ledger

The studio keeps a coverage ledger for each pack and important combination. It distinguishes **brief detection**, **specification**, **implementation**, **combination verification**, and **operating history**. Each demonstrated level points to reference projects, scenarios, evidence, limitations, and the pack version tested. A project can use an unproven combination with an explicit research path and review; the UI cannot claim that combination is already production-proven. Coverage is specific to the tested context, not a universal guarantee.

### Pack contract

Each pack defines its purpose, triggering evidence, variants, questions, required artifacts, related packs, risk conditions, role skills, verification scenarios, human gates, version, and reference evaluations. Packs move through Draft  Trial-tested  Proven, with the evidence and scope of that designation visible. New packs may be cloned, authored, or agent-drafted, but must pass review and evaluation before normal use. A pack cannot weaken universal permission or evidence rules. Projects pin pack versions.

## 4. Delivery lifecycle

The BA-facing journey is:

**Intake  Pick project type/capabilities  Shape  Clarify  Spec  Design/Architecture  Plan  Test design  Build  Verify and demo  Release  Maintain.**

Stages may overlap, repeat, or reorder. A small site may need fewer reviews; modernization of an existing Java app may start with code archaeology and characterization tests before a new spec. Stage prerequisites and approvals remain explicit. A general stage-graph engine is a **later candidate**, to be justified by the manual pilot.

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

At intake, record the intended business outcome, current baseline (or how to establish one), measurable indicator, data source, owner, expected review date, and plausible external influences. If a baseline is unavailable, mark it unknown rather than inventing one. For example, a clinic might measure weekly scheduling calls and no-show rate before and after launch. The release review establishes that agreed behavior works; a later outcome review evaluates whether the clinic's goal was achieved. The latter may generate a change request without retroactively changing the release acceptance.

### Interaction contract

For capability boundaries, record the event, source of truth, timing, duplicate/retry behavior, failure path, derived state, reconciliation owner, and test scenarios. Examples: Booking  Payment, Job completion  Payout, Tenant access  RAG retrieval, CMS publication  Search index.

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

Initial role perspectives: **Shaper/Product analyst, Spec writer, Experience designer, Architect, Builder, Independent verifier/critic, and Scribe**. Research, migration, security, payments, accessibility, and archetype specialists are activated as needed. These are roles/skills, not necessarily separate simultaneous agents or paid models. The orchestrator is deterministic software; it does not ask an LLM to grant access or approve a gate.

The Builder can add and maintain ordinary code-level tests. Approved acceptance criteria and held-out verification cases are protected from unilateral Builder changes. An independent verifier checks the outcome. A different model can help detect shared blind spots, but is not required for the initial Plus-plan pilot.

Agent outputs include proposals, sources, assumptions, unresolved questions, observed tool/test results, and limitations. Self-reported confidence may help route review but never substitutes for evidence. Runs stop on blockers, budget limits, repeated failures, or a material upstream change; partial work stays inspectable.

## 6. BA-facing experience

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

Feedback is classified as **defect against approved scope**, **clarification**, or **new requirement**. "Not sure" asks an analyst to propose a classification. A client-facing response can be a simple document or reviewed link; significant approval binds to an exact version and requires an authenticated or otherwise suitable confirmation design, to be settled before client use.

## 7. Conceptual records and evidence

| Family | Key records |
| --- | --- |
| Project | Project, people/roles, capability manifest, stack components, outcome contract |
| Product truth | Source, requirement/version, rule, question/answer, decision, assumption, exclusion, deferred item |
| Design/plan | Journey, prototype, state model, interaction contract, permission matrix, milestone, dependency, risk |
| Execution | Agent task/run, context/version references, tool and approval events, code/PR reference, budget usage |
| Evidence | Verification case and method, observed result, reviewer finding, exception, acceptance |
| Delivery | Release candidate, deployment, handoff, incident, support change, outcome observation |

Relationships should answer: **source  requirement  criterion  design/code  verification  evidence  approval**. Each accepted result is tied to exact versions. Verification may be executable, statistical/eval-based, fixture-based, parity-based, or subjective with a named reviewer. For AI apps, record prompt/model/retrieval versions, representative and adversarial eval cases, citations/groundedness, latency, and cost per request.

Versioned Git files are a strong candidate for portable specifications, packs, and code. A database may be appropriate for live workflow, approvals, search, permissions, and run events. **The exact storage split is unproven.** The invariant is a reliable export and manual continuation path. Retention/deletion rules differ for decision history, client documents, personal data, logs, and evidence.

## 8. Risk, fit, and economic model

Risk is based on **conditions and combinations**, not solely the industry name: money movement, accounts and authorization, cross-tenant data, health/personal information, third-party scraping, migrations, real-time collaboration, and AI access to private content. Packs can add checks; they cannot remove baseline safeguards. A fit check can recommend research, external review, reduced scope, or declining a project.

Each project has separate estimates for **studio delivery effort/usage** and **generated app operating costs**. Early proposal mode can draft scope, assumptions, exclusions, questions, milestones, and a conditional price/time range; the owner reviews it before any client commitment. The proposed 25% ceremony budget is a hypothesis to measure, not a universal rule.

For the first pilot, use the existing ChatGPT Plus/Codex allowance, free local tools, synthetic/anonymized data, and no automatic purchase of credits. The local studio's future direct agent integration and commercial eligibility must be checked against the chosen sign-in/runtime terms at implementation time. Keep a thin provider adapter, but do not build several adapters before one workflow works.

## 9. Evidence from paper walkthroughs

| Case | What the model had to discover |
| --- | --- |
| Clinic booking + deposit + reminders | Authoritative calendar, patient identity, late payment, cancellation and communication policy, sensitive data/vendor review |
| Booking marketplace + payout | Independent booking/job/payment/payout states, post-payout dispute, fee/loss owner, reconciliation |
| Multi-tenant AI knowledge app | Tenant and document permission inheritance into chunks, caches, citations, history and reports; abstention/evals; cost and retention |
| Busy BA project | Overview must prioritize a few actions while the inbox retains all decisions; assigning a question is not resolving it |
| Brownfield modernization (from companion design record) | Characterize existing behavior and trace source code before claiming a new approved spec |

Paper scenarios are design probes, **not production proof**. Future evaluations must include ambiguous, contradictory, hostile, scanned, multilingual, and changed-after-approval inputs.

## 10. Adoption path

| Level | Capability | Evidence to advance |
| --- | --- | --- |
| 0 | Plain templates and checklists | A person can complete the workflow manually |
| 1 - pilot | Stable IDs, links, trace check, reviewed agent prompts | A real anonymized small project yields useful scope, decisions, one verified milestone; measure review/rework |
| 2 | Local UI, project types/capability registry, decision and review views | Repeated use shows which screens and packs reduce missed decisions |
| 3 | Derived stage graph, change propagation, automated run orchestration | Multiple projects and changes justify the complexity; regression cases pass |

The pilot begins at **Level 1**, before building the full studio app. Compare against a similar "plain agent plus spec" workflow where practical. Track first-pass acceptance, missed questions, rework, owner review time, agent usage, escaped defects, and estimate accuracy. A proposal draft may be the first useful output, followed by one working, reviewed milestone. Use an early preview when it helps; production deployment is not mandatory for the first milestone.

The pilot also tests the **BA experience**. Give a product-oriented participant a brief and observe whether they can correct a false inference, understand and answer a decision, identify the effect of a change, and accept or reject a milestone from scenarios and evidence without the owner translating technical terms. Record confusion, missed decisions, time spent, and interventions. A successful agent run does not establish that the studio is usable by its intended operator.

## 11. Open decisions before implementation

1. Select an actual small, anonymized pilot brief or existing project. Confirm it represents work the studio should eventually support.
2. Decide measurable pilot success criteria and a reasonable time/usage ceiling.
3. Decide the initial project workspace and source-control approach after the manual pilot.
4. Choose the first studio stack and agent integration only after observing the pilot; Spring Boot is a natural candidate given the owner's review strength.
5. Define exact supervisor/operator/client/technical-review approval powers before multi-user access.
6. Test whether file-based artifacts remain usable at realistic scale; choose the storage split from observed needs.
7. Validate pack detection and composition against a diverse reference corpus, including brownfield and hybrid apps.
8. Decide client communication and authenticated approval method before real client use.
9. Set data retention, deletion, backup, and restore behavior before ingesting real client material.
10. Revisit numerical thresholds (question counts, ceremony share, gate reviews, maturity labels) using measured data rather than defaults.
11. Define the first pilot's outcome contract and a post-release review method if the pilot reaches real use; do not confuse the delivery acceptance with business impact.
12. Define evidence thresholds for each level of the capability coverage ledger and test whether a BA understands those labels.

## 12. Current boundary

This draft authorizes no code, client contact, deployment, payment integration, or use of real client data. The next paper decision is to choose a pilot and define its brief, baseline comparison, expected artifacts, and review rubric. Any implementation format or vendor integration remains provisional until that exercise shows the need.

