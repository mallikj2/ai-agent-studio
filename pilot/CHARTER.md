# Pilot charter (template)

Fill this in before any agent is run. Keep real project material out of the studio code repository: store the pilot project folder privately (`pilot/projects/` is git-ignored).

## 1. Brief
- Source (file or description), and who anonymized it:
- Why it represents work the studio should eventually support:
- Selection check (aim for all yes): 1-2 capabilities; 3-5 journeys; no money movement or health data; someone can answer questions (even role-played); fits in 1-2 milestones; at least one boundary between two capabilities (for example booking and notification).

## 2. Planted tests
- One deliberate contradiction in the brief (what and where):
- One change request after the spec is approved (what):

## 3. Baseline
Choose one: (a) two comparable slices of this project, one with the studio workflow and one with a plain agent plus a written spec; or (b) accept a single run and treat results as qualitative only.
- Chosen option and how the slices are split:

## 4. Success numbers and ceiling
| Measure | Target |
| --- | --- |
| First-pass acceptance (criteria passing without rework) | |
| Rework loops per milestone | |
| Questions the owner found later that the Shaper missed | |
| Owner review time | |
| Ceremony overhead (non-build agent runs plus owner review time, as a share of the planned price; hypothesis 25%) | |
| Estimate accuracy (proposal vs actual) | |
| Agent usage ceiling and calendar ceiling | |

## 5. Stop criteria
What result makes you simplify or abandon the approach? (Example: ceremony overhead well above 25% with no fewer missed questions than the baseline.)

## 6. Roles and tools
- Which tool runs each role prompt:
- Which second tool acts as Critic (different from the one that produced the work, where possible):
- Rule: Test Author and Builder are never the same run; neither is the Critic.

## 7. Expected artifacts
Proposal (scope, assumptions, exclusions, questions, conditional price/time range, milestones); SRC, Q, DEC, REQ, RULE, AC files; one milestone with failing tests, code, EV files; trace check output; CR for the planted change; metrics log.

## 8. Outcome note (only if the pilot may reach real use)
Outcome | Baseline (or "unknown") | Indicator | Review date

## 9. Review rubric (owner, after each stage)
| Stage | Look for | Pass? |
| --- | --- | --- |
| Shape | Every claim has a source quote; contradiction found; fit check done | |
| Clarify | Questions are blocking or defaulted; none duplicated; consequences stated | |
| Spec | Every REQ has AC; no approval on unconfirmed assumptions; trace check has no errors | |
| Build | Tests unmodified; scope respected; run log shows real test output | |
| Verify | Evidence matches current criterion versions; failures not waived silently | |
| Change | Impact list matches the trace check; stale evidence re-run | |

## 10. BA test (second phase, after the owner has run it once)
Participant, brief, and what you will observe: can they correct a false inference, answer a decision, see the effect of a change, and accept or reject a milestone from scenarios and evidence without help. Record confusion, missed decisions, time, interventions.
