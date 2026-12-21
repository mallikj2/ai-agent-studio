# AI Agent Studio

A local, human-supervised foundation for turning a project brief into a traceable delivery plan. This first slice is a **manual pilot UI**, not an autonomous coding agent or a production delivery platform.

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
3. Record requirements as versioned text; add decisions with owners and consequences.
4. Move the project through Intake, Shape, Clarify, Spec, Design, Plan, Build, Verify, Release, and Maintain. Stages are a tracking aid; the UI does not claim they are verified gates.
5. Add new archetype presets locally. These remain draft presets until evaluated; selecting one does not imply proven capability.
6. Open a project and choose **Delete project** to move it to Trash. Use **Trash** on the overview to restore it. Trash is recoverable; there is no permanent deletion in this pilot.

## Current limits

- No LLM calls, Codex integration, autonomous work, approval enforcement, authentication, deployment, or real test evidence yet.
- One trusted local operator. Do not place sensitive client data in this pilot.
- Requirements are append-only snapshots in this slice. A future change center will trace impacts and invalidate affected evidence.
- The design draft is the source for the larger vision. This repository starts deliberately with the project ledger and review surface.

## Planned next slices

Manual pilot on a synthetic VRIKSHA lead/quote tracker; refine the record model from observations; then add source traceability, explicit gate approvals, evidence links, change impact, and bounded Codex task execution. See the GitHub Project for implementation tasks.

