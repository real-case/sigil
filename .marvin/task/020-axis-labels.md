---
slug: axis-labels
type: feature
status: ready
created: 2026-12-25
tracker: .marvin/plan/ui-ux-audit/plan.md#P4.T2
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: c6d7d301aaaf523b
---

# Axis and value labels in Recharts widgets

## Goal

Make the axis names, values and annotations of grouped bars, waterfalls, lines and scatter plots follow the measured width.

## Context

- `src/widgets/shared/label-layout.ts` — the rules P4.T1 wrote for the single-series bar chart.
- `src/widgets/shared/ReferenceLayer.tsx` — annotation labels sat inside the plot and met the label of a target line.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/widgets/shared/label-layout.ts
    action: edit
    intent: Row names, labels kept clear of each other, labels packed in rows.
  - id: F2
    path: src/widgets/shared/CategoryTick.tsx
    action: edit
    intent: Axis props for laid-out names.
  - id: F3
    path: src/widgets/shared/value-axis.ts
    action: new
    intent: Width of a value axis from its ticks.
  - id: F4
    path: src/widgets/shared/chart-text.ts
    action: edit
    intent: Tick format.
  - id: F5
    path: src/widgets/shared/ReferenceLayer.tsx
    action: edit
    intent: Annotation labels above the plot.
  - id: F6
    path: src/widgets/bar-chart
    action: edit
    intent: Grouped, stacked and waterfall bars use the layouts.
  - id: F7
    path: src/widgets/line-chart/LineChartView.tsx
    action: edit
    intent: Annotation rows, tick format and axis width.
  - id: F8
    path: src/widgets/scatter-chart/ScatterChartView.tsx
    action: edit
    intent: Tick format and axis width.
  - id: F9
    path: src/__tests__/label-layout.test.ts
    action: edit
    intent: Covers AC1 to AC3.
  - id: F10
    path: scripts/ui-check/baseline.json
    action: edit
    intent: Fixed entries removed.
  - id: F11
    path: specs/ui-ux-audit.md
    action: edit
    intent: BAR-6, BAR-7, BAR-8 and DASH-4 fixed.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given more rows than there is height for, when names are laid out, then only every n-th is drawn.
    implemented_by: [F1, F6, F9]
    oracle:
      kind: test
      ref: src/__tests__/label-layout.test.ts::names every row while there is height for it, then every second one
      run: npx vitest run src/__tests__/label-layout.test.ts
    failure: 60 names are printed over each other.
  - id: AC2
    statement: Given annotations close to each other, when laid out, then their labels take separate rows and never overlap.
    implemented_by: [F1, F5, F7, F9]
    oracle:
      kind: test
      ref: src/__tests__/label-layout.test.ts::shortens or drops what has no room, and never overlaps
      run: npx vitest run src/__tests__/label-layout.test.ts
    failure: Two events on one month hide each other.
  - id: AC3
    statement: Given value ticks of any size, when written, then no two of one axis read the same.
    implemented_by: [F4, F9]
    oracle:
      kind: test
      ref: src/__tests__/label-layout.test.ts::never writes two ticks of one axis the same way
      run: npx vitest run src/__tests__/label-layout.test.ts
    failure: Rounded ticks repeat.
  - id: AC4
    statement: Given every bar, line, scatter and dashboard preset, when drawn at 320, 480 and 768 px, then no axis or value label is cut or overlaps.
    implemented_by: [F2, F3, F5, F6, F7, F8, F10]
    oracle:
      kind: command
      ref: npm run test:ui
    failure: A label overflows in a dashboard tile only.
```

## Chosen Approach

**Stack compliance:** NATIVE

- Waterfall values give way only to each other, totals and large changes first: there is no legend to look a value up in.
- The width of a value axis is computed. The one Recharts measures itself does not settle in a dashboard.

## Non-goals

- Legends and the height of a chart: phase 5.

## Assumptions

- plan: ui-ux-audit#P4.T2

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
