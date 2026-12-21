# Level 1 pilot kit

Plain Markdown templates, role prompts and one small script. No application is needed to run the pilot, and every step can be done by hand in a terminal, as the design requires.

| Stage | Use | Human gate |
| --- | --- | --- |
| Charter | `CHARTER.md` | Owner |
| Intake / proposal | `templates/source.md`, `prompts/shaper.md` | Owner reviews shape and fit check |
| Clarify | `templates/question.md`, `templates/decision.md` | Named human answers |
| Spec | `prompts/spec-writer.md`, `templates/requirement.md`, `rule.md`, `criterion.md` | Owner approves (record role) |
| Plan | `templates/milestone.md` | Owner approves |
| Test design | `prompts/test-author.md` | Automated plus owner spot check |
| Build | `prompts/builder.md` (one milestone, one branch) | Tests unmodified |
| Verify | `prompts/critic.md`, `templates/evidence.md` | Reviewer accepts evidence |
| Change | `templates/change-request.md` | Owner approves new baseline |

Every agent run starts with `prompts/_common.md`.

## Running it

1. Copy `CHARTER.md` and fill it in. Make a private folder `pilot/projects/<name>/artifacts/` (git-ignored) and keep the real brief there, not in this repository.
2. Work through the stages above, one file per artifact (`ID_SCHEME.md`).
3. After every stage run `node pilot/scripts/trace.js pilot/projects/<name>/artifacts`. Fix errors before asking for approval; read warnings (stale pins, unconfirmed assumptions, unverified criteria) before approving.
4. Log each run in `METRICS.md`.
5. After the pilot, decide which concepts to keep, defer or cut, using the numbers.

`pilot/example/artifacts/` is a small synthetic project showing the format and what the checker reports.
