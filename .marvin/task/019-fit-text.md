---
slug: fit-text
type: feature
status: ready
created: 2026-12-25
tracker: .marvin/plan/ui-ux-audit/plan.md#P4.T1
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: bb4d540bce454a36
---

# Labels fitted by measured width

## Goal

Fit the labels of the bar chart and the treemap to the pixels they have, instead of counting characters.

## Context

- `src/widgets/bar-chart/BarChartView.tsx` — cut names at 10 to 16 characters and tilted them by item count.
- `src/widgets/treemap/TreemapView.tsx` — drew every name whole and let it run over the next tile.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/widgets/shared/fit-text.ts
    action: new
    intent: Measure text in its own font and shorten it to a width.
  - id: F2
    path: src/widgets/shared/label-layout.ts
    action: new
    intent: Tilt, step and room of category names; which column values keep a label.
  - id: F3
    path: src/widgets/shared/use-container-width.ts
    action: new
    intent: Width of the chart.
  - id: F4
    path: src/widgets/shared/CategoryTick.tsx
    action: new
    intent: An axis name with its whole form on hover.
  - id: F5
    path: src/widgets/shared/ValueLegend.tsx
    action: edit
    intent: Whole name on hover.
  - id: F6
    path: src/widgets/bar-chart/BarChartView.tsx
    action: edit
    intent: Use them for a single series.
  - id: F7
    path: src/widgets/treemap/TreemapView.tsx
    action: edit
    intent: Use them for tiles.
  - id: F8
    path: src/widgets/sandbox/datasets
    action: edit
    intent: Presets with capitals and Cyrillic.
  - id: F9
    path: src/__tests__/label-layout.test.ts
    action: new
    intent: Covers AC1 to AC3.
  - id: F10
    path: scripts/ui-check/baseline.json
    action: edit
    intent: Fixed entries removed.
  - id: F11
    path: specs/ui-ux-audit.md
    action: edit
    intent: BAR-3, BAR-4, BAR-5, TREE-2 and PIE-3 fixed.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given a text and a width in pixels, when it is fitted, then the result is measured to fit, Cyrillic included, and no character is split.
    implemented_by: [F1, F9]
    oracle:
      kind: test
      ref: src/__tests__/label-layout.test.ts::shortens to the longest start that fits with its ellipsis
      run: npx vitest run src/__tests__/label-layout.test.ts
    failure: A character count lets capitals overflow.
  - id: AC2
    statement: Given category names wider than their bands, when laid out, then none starts outside the chart.
    implemented_by: [F2, F9]
    oracle:
      kind: test
      ref: src/__tests__/label-layout.test.ts::starts no tilted name left of the chart
      run: npx vitest run src/__tests__/label-layout.test.ts
    failure: The first name loses its first letters.
  - id: AC3
    statement: Given columns narrower than their values, when laid out, then the peaks keep labels and none runs into another.
    implemented_by: [F2, F9]
    oracle:
      kind: test
      ref: src/__tests__/label-layout.test.ts::keeps the peak and drops the label that would run into it
      run: npx vitest run src/__tests__/label-layout.test.ts
    failure: Two values are printed over each other.
  - id: AC4
    statement: Given every single-series bar and treemap preset, when drawn at 320, 480 and 768 px, then no label is cut or overlaps.
    implemented_by: [F3, F4, F5, F6, F7, F8, F10]
    oracle:
      kind: command
      ref: npm run test:ui
    failure: A label overflows in the real font only.
```

## Chosen Approach

**Stack compliance:** NATIVE

- One rule for both widgets: a label that cannot show three letters is left out. No widget-specific flag was needed, so the plan stands.
- Numbers are never shortened: exact, compact, or no label.
- Values of a dense chart are labelled from the largest down; the rest stay in the tooltip and legend.

## Non-goals

- Grouped bars, waterfall and the other Recharts widgets: P4.T2.

## Assumptions

- plan: ui-ux-audit#P4.T1

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
