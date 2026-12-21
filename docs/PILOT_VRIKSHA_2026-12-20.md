# Manual pilot: synthetic VRIKSHA lead and quote tracker

Date: 2026-12-20. Scope: Intake  Pick archetypes  Shape  Clarify  Spec in the running v0.1 local UI. All business details are invented for evaluation. This is a product-model exercise, not an approved VRIKSHA implementation.

## Walkthrough record

| Step | What was entered or observed | Result |
| --- | --- | --- |
| Intake | B2B leads, assignment, qualification, itemized quote revisions, approval and response tracking. Outcome: reduce qualified-lead-to-approved-quote time; baseline unknown. | Brief and outcome persisted, but outcome has no structured indicator, source, owner, or review date. |
| Pick | Internal admin tool/dashboard plus workflow and approvals. | Both presets displayed. UI has no actual primary-versus-secondary designation, rationale, pack version, or capability coverage status. |
| Shape | Actors, journey, lead/quote states, records, approved-revision boundary and unknowns. | Stored as a generic "requirement snapshot" v1 because Shape has no distinct artifact. |
| Clarify | Approval authority/threshold, qualified-lead definition/clock start, and currency/tax/expiry questions. | Question, owner and consequence persisted. The threshold answer was explicitly labeled an exercise-only assumption, yet the UI displayed it as resolved. Two blocking questions remain open. |
| Spec | Provisional S1-S5 rules, acceptance examples, exclusions and exit conditions. | Stored as generic "requirement snapshot" v2. UI allowed the Spec stage with open blockers and no approval. This spec must not be treated as an approved build baseline. |

## Proposed acceptance examples

1. When quote Q-01 revision 2 is approved and revision 3 changes quantity, revision 3 cannot be marked Sent without new approval.
2. When two reps edit the same lead, the later save detects a conflict before overwriting the first update.
3. Rejection remains in the approval history after a rep revises and resubmits a quote.
4. A sent quote records the exact revision, approvers, send timestamp and manual delivery reference.

## Findings, in priority order

1. **Gate semantics:** the app tracks a single stage label but does not distinguish draft, ready for review, approved, blocked or sent back. It allowed Spec while two consequential questions were open. Add explicit artifact state and stage-entry/exit rules before agent execution.
2. **Decision provenance:** an exercise assumption can be marked "answered" like confirmed policy. Add decision type (assumption/confirmed/deferral), answerer, authority, evidence/source, due milestone and confirmation state. Reopen or invalidate dependent artifacts when policy changes.
3. **Artifact model:** Shape and Spec are undifferentiated requirement snapshots. Add typed, versioned artifacts with source links, acceptance examples, exclusions and a version-bound approval record. A new snapshot is not inherently the next version of the same document.
4. **Archetype composition:** checkboxes cannot identify primary type, additional capabilities or why they were selected. Show gaps and a pack's demonstrated coverage, especially at intersections.
5. **Outcome contract:** baseline "Unknown" is honest, but the app does not ask for indicator definition, data source, owner, expected review date or influences. The time-to-quote clock cannot be measured until "qualified" is defined.
6. **Review usability:** no side-by-side delta, traceability, test evidence or scenario review. A BA cannot safely approve a build candidate from this screen alone.
7. **Interaction contract:** the approval-to-send boundary needs source of truth, idempotency, retries, failures, reconciliation owner and tests. The prose snapshot cannot enforce or check these.
8. **Usability defect fixed:** adding a question persisted it, then a selector error prevented answer forms from wiring after refresh. Fixed in `public/app.js`; the answer/resolve path was exercised successfully afterward.
9. **Test isolation:** the original HTTP test wrote a disposable `Pilot` project into the local data file. The test now uses a temporary data file. Existing disposable data may still appear until cleaned up after the running app is stopped.

## Decision

**Proceed with the manual pilot model, revise the record model before automating agents.** The UI is useful for capturing the brief and making questions visible, but the Spec is provisional and blocked. The next slice should implement typed artifacts, decision authority, explicit gate status, and a version-bound review before any Builder task can consume the spec. Do not infer that this exercise validates production delivery or VRIKSHA business policy.

