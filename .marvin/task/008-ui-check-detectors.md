---
slug: ui-check-detectors
type: feature
status: ready
created: 2026-12-24
tracker: .marvin/plan/ui-ux-audit/plan.md#P1.T1
supersedes: none
stack: typescript, react
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: 53ddc669e7e77aff
---

# UI check: bare preset route and proven detectors

## Goal

Render one sandbox preset alone at the browser's real width, and detect cut, overlapping and shortened text, excess height and tab stops, and low contrast there, so the UI/UX audit has a machine-run first half.

## Context

- `src/widgets/sandbox/datasets/index.ts:62` — `WIDGET_ENTRIES`, the source of presets.
- `src/widgets/shared/theme.ts:427` — `setForcedTheme`, how the sandbox switches theme.
- `vite.config.ts:28` — the build writes to `dist/`, which npm publishes; the check builds elsewhere.
- Callers of the changed surface: none; `App.tsx` is a development-only entry.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/widgets/sandbox/App.tsx
    action: edit
    intent: Render BarePreset when the URL names a preset, an alert when it names one that does not exist, the sandbox otherwise.
  - id: F2
    path: src/widgets/sandbox/BarePreset.tsx
    action: new
    intent: URL parsing, font preloading, the bare view, and the data-ready flag set once the layout is stable.
  - id: F3
    path: scripts/ui-check/detectors.ts
    action: new
    intent: The detectors, one function that Playwright runs inside the page.
  - id: F4
    path: scripts/ui-check/fixtures.ts
    action: new
    intent: One seeded defect and its clean copy per detector. Covers AC1.
  - id: F5
    path: scripts/ui-check/run.ts
    action: new
    intent: Command line entry; builds the sandbox into .cache, visits states in parallel, prints findings and time per state.
  - id: F6
    path: package.json
    action: edit
    intent: The test:ui script, and playwright and axe-core as development dependencies.
  - id: F7
    path: package-lock.json
    action: edit
    intent: Lock the two dependencies.
contract:
  kind: cli
  signature: |
    npm run test:ui [-- --fixtures]
criteria:
  - id: AC1
    statement: Given a fixture per detector, when the check runs on the seeded and clean copies, then each defect is reported under its own rule only and each clean copy reports nothing.
    implemented_by: [F3, F4, F5]
    oracle:
      kind: command
      ref: npm run test:ui -- --fixtures
    failure: A detector that never fires, or one that fires on the clean copy.
  - id: AC2
    statement: Given six dense presets, when the check runs at 320, 480 and 768 px in both themes, then all 36 states become ready and the projected full run is under five minutes.
    implemented_by: [F1, F2, F5, F6, F7]
    oracle:
      kind: command
      ref: npm run test:ui
    failure: A state that never settles is skipped instead of failing the run.
  - id: AC3
    statement: Given an unknown widget, dataset or theme in the URL, when the page opens, then it shows an alert and is flagged as an error, not as ready.
    implemented_by: [F1, F2]
    oracle:
      kind: prose-review
    failure: A typo renders an empty page that passes with no findings.
no_oracle:
  reason: The task adds the test tool itself; its proof is a command on seeded defects, not a vitest case.
```

## Chosen Approach

**Stack compliance:** EXTENSION — `playwright` and `axe-core`, development only (plan decision D1).

- `detect` is serialised into the page, so it may not reference module scope.
- Fonts load before the first render: Recharts caches measured text widths, and a late face would change the result from run to run.
- axe judges CSS `color`, so contrast of SVG text has its own detector that reads `fill` and the shapes painted before it.
- A dashboard is judged tile by tile for height and has no tab-stop budget, as AC-7 and AC-12 of the plan say.
- Rejected: Storybook test runner (one preset has no story) and pixel comparison (does not name the defect).

## Non-goals

- The baseline, the full matrix and the CI job (P1.T2), the simulated host (P2.T2), any fix to a widget.

## Assumptions

- plan: ui-ux-audit#P1.T1
- A label shortened in script or CSS is a finding only when no longer label, `title` or `aria-label` in the same widget holds the full text; correct now if wrong.

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
