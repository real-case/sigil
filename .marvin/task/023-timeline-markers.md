---
slug: timeline-markers
type: feature
status: ready
created: 2026-12-25
tracker: .marvin/plan/ui-ux-audit/plan.md#P4.T5
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: d7a12b729dd63dea
---

# Timeline marker labels

## Goal

Give marker labels of a timeline rows of their own, so that Now and a milestone near it are both readable.

## Context

- `src/widgets/timeline/TimelineView.tsx` — printed every global marker on one line, to the right of its mark or to the left near the edge.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/widgets/timeline/TimelineView.tsx
    action: edit
    intent: Markers and Now share up to three rows; lane and bar names by measured width.
  - id: F2
    path: src/__tests__/label-layout.test.ts
    action: edit
    intent: Unchanged; the oracle of AC1.
  - id: F3
    path: scripts/ui-check/baseline.json
    action: edit
    intent: Fixed entries removed.
  - id: F4
    path: specs/ui-ux-audit.md
    action: edit
    intent: TIME-1, TIME-2 and DASH-10 fixed.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given two markers close to each other, when laid out, then their names take different rows.
    implemented_by: [F1, F2]
    oracle:
      kind: test
      ref: src/__tests__/label-layout.test.ts::puts neighbouring labels in different rows
      run: npx vitest run src/__tests__/label-layout.test.ts
    failure: Now is printed over Code freeze.
  - id: AC2
    statement: Given every timeline preset, when drawn at 320, 480 and 768 px, then no text is cut or overlaps.
    implemented_by: [F1, F3, F4]
    oracle:
      kind: command
      ref: npm run test:ui -- --widget timeline
    failure: Now is cut at the right edge.
  - id: AC3
    statement: Given a timeline or calendar tile in a dashboard, when drawn at the same widths, then the same holds.
    implemented_by: [F1, F3]
    oracle:
      kind: command
      ref: npm run test:ui -- --widget dashboard
    failure: The tile is narrower than any viewport checked alone.
```

## Chosen Approach

**Stack compliance:** NATIVE

- The rows are the ones the annotations of a line chart use. The line of a marker reaches up to its own name.
- Every marker carries its whole name in a title, also when there is no room to draw it.

## Non-goals

- The height of many lanes: P5.T3.

## Assumptions

- plan: ui-ux-audit#P4.T5

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
