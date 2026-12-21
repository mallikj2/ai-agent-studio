# AI Agent Studio

A local, human-supervised foundation for turning a project brief into a traceable delivery plan. This is a **manual pilot UI**, not an autonomous coding agent or a production delivery platform.

## Run locally

Requires Node.js 20 or newer. No install step or paid API key is needed.

```sh
npm start
```

Open `http://127.0.0.1:4173`. Data lives in `data/studio.json` in this folder and is excluded from Git. Set `STUDIO_PORT` to choose another port. The server binds to loopback only.

Run checks with `npm test`.

## First workflow

1. Create a project from a brief. Select a primary archetype and optional additional archetypes. The choices are presets, not hard boundaries.
2. Capture a business outcome and baseline, including an explicit unknown baseline when needed.
3. Write typed Shape and Spec drafts with a source reference. Each type has its own version sequence. Earlier generic requirement snapshots remain readable as legacy notes.
4. Add blocking questions with owners and consequences. Mark an answer as an assumption or a confirmed decision, and identify its human answerer.
5. Record a named human review of the latest Shape and Spec versions. The Spec review is blocked until the latest Shape is reviewed and blocking decisions are confirmed. A later decision or upstream change makes an approved Spec stale. Build and later stage labels require a current reviewed Spec.
6. Add new archetype presets locally. These remain draft presets until evaluated; selecting one does not imply proven capability.
7. Open a project and choose **Delete project** to move it to Trash. Use **Trash** on the overview to restore it. Trash is recoverable; there is no permanent deletion in this pilot.

## Current limits

- No LLM calls, Codex integration, autonomous work, authenticated approval, deployment, or real test evidence yet. A reviewer name is a local record, not an identity check.
- One trusted local operator. Do not place sensitive client data in this pilot.
- Typed drafts are append-only snapshots. Source references are free text; formal source-to-rule trace links and change impact are future work.
- The design draft is the source for the larger vision. This repository starts deliberately with the project ledger and review surface.

## Planned next slices

The [synthetic VRIKSHA pilot](docs/PILOT_VRIKSHA_2026-12-20.md) informed this slice. Next: structured source-to-rule traceability, authenticated approval, evidence links, change impact, and bounded Codex task execution. See the GitHub Project for implementation tasks.

