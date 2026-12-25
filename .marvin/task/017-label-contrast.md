---
slug: label-contrast
type: feature
status: ready
created: 2026-12-25
tracker: .marvin/plan/ui-ux-audit/plan.md#P3.T5
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: a6d9298019e8a4d7
---

# Contrast on sunken surfaces and SVG labels

## Goal

Make every text in a widget reach 4.5:1 on what is really behind it.

## Context

- `src/widgets/treemap/TreemapView.tsx` — labels were white on every tile, 2.4:1 in the dark theme.
- `src/widgets/shared/theme.ts` — muted text was 4.41:1 on the sunken surface.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/widgets/shared/ink.ts
    action: edit
    intent: White while it is readable, else black, for a label on any fill.
  - id: F2
    path: src/widgets/shared/color-audit.ts
    action: edit
    intent: The colour that a mix in OKLab paints.
  - id: F3
    path: src/widgets/shared/color-scale.tsx
    action: edit
    intent: Choose the cell ink from the painted colour, not from the nearest step.
  - id: F4
    path: src/widgets/treemap/TreemapView.tsx
    action: edit
    intent: One ink per tile; no inherited stroke, no shadow.
  - id: F5
    path: src/widgets/timeline/TimelineView.tsx
    action: edit
    intent: The shared ink.
  - id: F6
    path: src/widgets/heatmap/HeatmapView.tsx
    action: edit
    intent: The shared ink.
  - id: F7
    path: src/widgets/distribution/DistributionView.tsx
    action: edit
    intent: A halo behind the median label.
  - id: F8
    path: src/widgets/shared/theme.ts
    action: edit
    intent: Muted text of the light theme one step darker.
  - id: F9
    path: scripts/ui-check
    action: edit
    intent: Judge the stroke when it is painted over the fill; a fixture for it; the baseline.
  - id: F10
    path: src/__tests__/ink.test.ts
    action: edit
    intent: Covers AC1.
  - id: F11
    path: src/__tests__/palette.test.ts
    action: edit
    intent: Covers AC2.
  - id: F12
    path: src/__tests__/cohort-math.test.ts
    action: edit
    intent: Covers AC3.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given any series colour of either theme and its tints, when a label is put on it, then the ink has at least 4.5:1.
    implemented_by: [F1, F2, F4, F5, F10]
    oracle:
      kind: test
      ref: src/__tests__/ink.test.ts::keeps white where white is readable
      run: npx vitest run src/__tests__/ink.test.ts
    failure: A colour in the middle of the range fails with both inks.
  - id: AC2
    statement: Given each text role, when compared with every surface token, sunken included, then it has at least 4.5:1.
    implemented_by: [F8, F11]
    oracle:
      kind: test
      ref: src/__tests__/palette.test.ts::keeps the legacy flat textMuted in step with texts.muted
      run: npx vitest run src/__tests__/palette.test.ts
    failure: A surface is added and nobody checks text on it.
  - id: AC3
    statement: Given a cell anywhere on a scale, between steps too, when a value is printed, then the ink has at least 4.5:1.
    implemented_by: [F3, F6, F12]
    oracle:
      kind: test
      ref: src/__tests__/cohort-math.test.ts::keeps ${name} ${kind} cell text at 4.5:1 or better
      run: npx vitest run src/__tests__/cohort-math.test.ts
    failure: The nearest step passes and the painted mix does not.
  - id: AC4
    statement: Given the full matrix, when the check runs, then the only contrast findings left are treemap labels that run over their tile.
    implemented_by: [F7, F9]
    oracle:
      kind: command
      ref: npm run test:ui
    failure: The check does not see a stroke that covers the glyphs.
```

## Chosen Approach

**Stack compliance:** NATIVE

- Pure black instead of a softened one: with pure black and white, the better of the two is never under 4.58:1.
- White is kept wherever it passes, so the look changes only where contrast requires it.

## Non-goals

- Fitting treemap labels to their tiles (phase 4).

## Assumptions

- plan: ui-ux-audit#P3.T5

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
