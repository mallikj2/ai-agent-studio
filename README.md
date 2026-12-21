# AI Agent Studio

A local, human-supervised foundation for turning a project brief into a traceable delivery plan. This is an **exploratory manual pilot UI**, not an autonomous coding agent or a production delivery platform. The [v2 combined design draft](docs/DESIGN_DRAFT.md) is the current product direction; existing UI features do not imply that the Level 1 pilot has been validated.

## Run locally

Requires Node.js 22.3 or newer. Install the document parsers once; no paid API key is needed.

```sh
npm install
npm start
```

Open `http://127.0.0.1:4173`. Data lives in `data/studio.json` in this folder and is excluded from Git. Set `STUDIO_PORT` to choose another port. The server binds to loopback only.

Run checks with `npm test`.

## First workflow

1. Create a project from a typed brief, a PDF/Word requirements document, or both. Select a primary archetype and optional additional archetypes. The choices are presets, not hard boundaries. Uploaded files are limited to 5 MB; selectable document text is extracted, and the original is kept under `data/uploads/` for download from the project. Scanned PDFs need OCR first.
2. Capture a business outcome and baseline, including an explicit unknown baseline when needed.
3. Write typed Shape and Spec drafts with a source reference. Each type has its own version sequence. Earlier generic requirement snapshots remain readable as legacy notes.
4. Add blocking questions with owners and consequences. Mark an answer as an assumption or a confirmed decision, and identify its human answerer.
5. Record a named human review of the latest Shape and Spec versions. The Spec review is blocked until the latest Shape is reviewed and blocking decisions are confirmed. A later decision or upstream change makes an approved Spec stale. Build and later stage labels require a current reviewed Spec.
6. Add new archetype presets locally. These remain draft presets until evaluated; selecting one does not imply proven capability.
7. Open a project and choose **Delete project** to move it to Trash. Use **Trash** on the overview to restore it. Trash is recoverable; there is no permanent deletion in this pilot.
8. Add source notes and individual rules with acceptance examples. A Spec draft must link every current rule before review. Propose a rule change in Change center, inspect the impact note, then record a human approval or rejection. An approved change retains the old rule version and requires a new Spec version and review.
9. After a Spec review, record manual acceptance observations against a linked rule example. Choose passed, failed, or not run; describe the method, observed result, recorder, and optional evidence reference. Each record pins the Spec and rule version plus the example text. Old observations remain visible as stale when their inputs change. These reports do not approve a milestone or release.

## Current limits

- No LLM calls, Codex integration, autonomous work, authenticated approval, deployment, or real test evidence yet. A reviewer name is a local record, not an identity check.
- One trusted local operator. Do not place sensitive client data in this pilot. The server rejects unexpected `Host` and `Origin` headers and non-JSON write bodies to reduce cross-site browser access. There is still no login or protection against a malicious local process.
- The original brief and added source notes can be linked to structured rules. Shape/Spec source references remain free text. Change impact currently identifies the linked Spec and stage; design, code, tests and schedule effects still require manual review.
- Acceptance observations are local, self-reported records. Evidence references are text only; the app does not capture files, run tests, authenticate the recorder, or independently verify a result. Existing projects acquire an empty observation list when used; their historical records are preserved.
- Existing data migrates on restart. A one-time `data/studio.json.pre-v3.bak` backup is made before migration. Old generic snapshots remain available as legacy notes.
- The design draft is the source for the larger vision. This repository starts deliberately with the project ledger and review surface.

## Level 1 pilot kit

The pilot itself runs from [`pilot/`](pilot/README.md): artifact templates, an ID scheme, five role prompts (Shaper, Spec Writer, Test Author, Builder, Critic), a pilot charter template, and `pilot/scripts/trace.js`, which checks links, approvals, stale pins and unverified criteria and prints a trace matrix. It needs no server and no API key. The application in this repository is frozen as an exploratory spike; new studio features wait for pilot results.

## Design direction and next work

The [v2 combined design draft](docs/DESIGN_DRAFT.md) supersedes v1 for product scope and pilot sequencing. Its companion source record, `AI_AGENT_STUDIO_DESIGN_update.md`, governs schema, format, and stage-graph details where they conflict; that record is not included in this repository. The draft's Section 12 limits Level 1 work to pilot materials: Markdown templates, role prompts, and small ID/trace-matrix scripts. The current UI predates that boundary and remains an exploratory artifact; do not treat it as authorization for more studio application features or real client use.

The next design task is a pilot charter with an anonymized real brief, baseline comparison, measurable success and stop criteria, time/usage ceiling, four-field outcome note when relevant, role/Critic assignments, expected artifacts, and review rubric. The first proposed pilot deliverable is a proposal generator, followed by one verified milestone. The [synthetic VRIKSHA walkthrough](docs/PILOT_VRIKSHA_2026-12-20.md) remains historical evidence about the earlier UI, not the new pilot charter. Existing GitHub issues describe candidate work and should be reprioritized against v2 before further implementation.

