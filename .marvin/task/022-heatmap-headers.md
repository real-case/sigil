---
slug: heatmap-headers
type: feature
status: ready
created: 2026-12-25
tracker: .marvin/plan/ui-ux-audit/plan.md#P4.T4
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: 8ea5d951347fac3f
---

# Heatmap column headers

## Goal

Thin the headers of a heatmap out instead of printing them over each other.

## Context

- `src/widgets/heatmap/HeatmapView.tsx` — tilted every header above 8 columns, reserved a fixed 84 by 72 px for them and cut names at 16 characters.
- `src/widgets/heatmap/CalendarView.tsx` — printed the first month even when it is a week long.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/widgets/shared/label-layout.ts
    action: edit
    intent: Headers above columns.
  - id: F2
    path: src/widgets/shared/fit-text.ts
    action: edit
    intent: Letter spacing and capitals count.
  - id: F3
    path: src/widgets/heatmap/HeatmapView.tsx
    action: edit
    intent: Headers, row names and cohort values by measured width.
  - id: F4
    path: src/widgets/heatmap/CalendarView.tsx
    action: edit
    intent: A month name that would touch the next one is left out.
  - id: F5
    path: src/__tests__/label-layout.test.ts
    action: edit
    intent: Covers AC1 and AC2.
  - id: F6
    path: scripts/ui-check/baseline.json
    action: edit
    intent: Fixed entries removed.
  - id: F7
    path: specs/ui-ux-audit.md
    action: edit
    intent: HEAT-1, HEAT-2 and HEAT-4 fixed.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given more headers than fit, when laid out, then only every n-th is drawn.
    implemented_by: [F1, F3, F5]
    oracle:
      kind: test
      ref: src/__tests__/label-layout.test.ts::thins tilted headers out instead of printing them over each other
      run: npx vitest run src/__tests__/label-layout.test.ts
    failure: 24 hours become an unreadable band.
  - id: AC2
    statement: Given long headers, when laid out, then none runs past the chart.
    implemented_by: [F1, F2, F3, F5]
    oracle:
      kind: test
      ref: src/__tests__/label-layout.test.ts::runs no header past the room left for it
      run: npx vitest run src/__tests__/label-layout.test.ts
    failure: The last header is cut.
  - id: AC3
    statement: Given every heatmap preset, when drawn at 320, 480 and 768 px, then no text is cut or overlaps.
    implemented_by: [F3, F4, F6, F7]
    oracle:
      kind: command
      ref: npm run test:ui -- --widget heatmap
    failure: A month or row name overlaps.
```

## Chosen Approach

**Stack compliance:** NATIVE

- Headers take only the height and overhang they need, so the cells gain the rest. Every cell still names its row and column in the tooltip.
- Row names use the rule of the horizontal bar chart.

## Non-goals

- The height of many rows: P5.T2.

## Assumptions

- plan: ui-ux-audit#P4.T4

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
