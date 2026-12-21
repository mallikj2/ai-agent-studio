# ID scheme and artifact format

One Markdown file per artifact, named `<ID>.md`, with YAML-style front matter. IDs are never reused and files are never deleted: set `lifecycle: withdrawn` or `superseded` instead.

| Prefix | Type | Lifecycle values | Needs named human approval |
| --- | --- | --- | --- |
| `SRC-` | source (original brief, transcript, document) | recorded, withdrawn | no |
| `Q-` | question | recorded, withdrawn | no |
| `DEC-` | decision (assumption, confirmed, deferral) | recorded, withdrawn | no |
| `REQ-` | requirement | draft, proposed, approved, superseded, withdrawn | yes |
| `RULE-` | business rule | same as REQ | yes |
| `AC-` | acceptance criterion (child of a REQ or RULE, `parent:`) | same as REQ | yes |
| `MS-` | milestone | same as REQ | yes |
| `EV-` | evidence of one criterion at one version | recorded, withdrawn | no |
| `CR-` | change request | same as REQ | yes |
| `RISK-` | risk | recorded, withdrawn | no |

## Required front matter

Every file: `id`, `type`, `title`, `version` (whole number, bump on any substantive edit), `lifecycle`.

When `lifecycle: approved`: `approved_by`, `approver_role` (supervisor, operator, client, tech-reviewer) and `approved_version` equal to `version`. Editing an approved artifact means a new version in `proposed`, so approval always binds to an exact version.

## Links

```yaml
links:
  - derives_from: DEC-001@1   # "@1" pins the version used; the checker warns when the target moves on
  - blocks: REQ-002
```

Useful relations: `derives_from`, `references`, `supersedes`, `blocks`, `constrains`. Approved artifacts must version-pin their `derives_from`, `references`, and `constrains` links. Acceptance criteria use `parent:` plus `parent_version:`, and evidence uses `criterion:` plus `criterion_version:`. A changed parent makes the criterion and its evidence stale until reviewed against the new version.

## Decisions and provenance

`DEC-` files carry `kind: assumption | confirmed | deferral`. A confirmed decision names who answered (`answered_by`). The checker rejects an approved artifact that derives from an unconfirmed assumption. Record a confirmed decision before approval; an exception process has not been defined for this pilot.

## Checking

```sh
node pilot/scripts/trace.js <artifacts-dir>
```

Prints the trace matrix (requirement, criterion, latest evidence, reported status) and lists errors and warnings. Exit code 1 means errors. A reported pass is not independent verification or release acceptance. The script checks current files, not approval identity or Git history. See `pilot/example/artifacts/` for a synthetic project.
