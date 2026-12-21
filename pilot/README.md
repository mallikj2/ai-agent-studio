# Level 1 pilot kit

Use the Markdown templates, role prompts and Node scripts from the Studio root. No server is required.

## Import saved replies

Run `npm run pilot:import -- raw.md artifacts notes --dry-run` before removing the preview flag. Put owner-authored SRC files in artifacts first. A Shaper reply needs SHAPE.md and at least one open Q. DEC assumptions and source-linked RISK files are optional. Use a FILE: filename.md line followed by fenced Markdown for each. Keep the original reply for review of any unfenced text. Check the result with `npm run pilot:trace -- artifacts`.

For a single-document baseline use `npm run pilot:import -- --plain raw.md run-directory`. This preserves UTF-8 Markdown as SPEC.md. Both modes refuse overwrites. Use a fresh directory for a repeat experiment. Keep evaluation files outside agent context.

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
