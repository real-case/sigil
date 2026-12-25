---
slug: table-keyboard
type: feature
status: ready
created: 2026-12-25
tracker: .marvin/plan/ui-ux-audit/plan.md#P3.T3
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: fd7947f1939ba296
---

# Keyboard sorting and scrolling in the table

## Goal

Let a keyboard user sort the table and reach the columns that are off the edge.

## Context

- `src/widgets/table/TableView.tsx` — sorting sat on a click handler of `<th>`, and the scroll area could not take focus.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/widgets/table/TableView.tsx
    action: edit
    intent: A button in each sortable header; the scroll area is a focusable named region while it overflows.
  - id: F2
    path: src/widgets/shared/use-overflow.ts
    action: edit
    intent: Whether a scroll container has anything to scroll.
  - id: F3
    path: scripts/ui-check/interactions.ts
    action: edit
    intent: Cases that drive a preset with the keyboard; the table is the first.
  - id: F4
    path: scripts/ui-check/run.ts
    action: edit
    intent: Run the cases next to the matrix.
  - id: F5
    path: src/widgets/sandbox/datasets/table.ts
    action: edit
    intent: A sortable preset wider than 320 px.
  - id: F6
    path: scripts/ui-check/baseline.json
    action: edit
    intent: Drop the fixed entries.
  - id: F7
    path: specs/ui-ux-audit.md
    action: edit
    intent: TABLE-2, TABLE-3 and DASH-7 fixed.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given a sortable table wider than its container, when the user presses Tab, Enter and Space on a header and an arrow key on the area, then the column sorts, aria-sort follows and the area scrolls.
    implemented_by: [F1, F2, F3, F4, F5]
    oracle:
      kind: command
      ref: npm run test:ui -- --widget table
    failure: Buttons that sort but leave aria-sort behind tell a screen reader nothing.
  - id: AC2
    statement: Given a table that fits, when it renders, then its scroll area is no tab stop.
    implemented_by: [F1, F2]
    oracle:
      kind: prose-review
    failure: Every table gains an empty stop.
  - id: AC3
    statement: Given the existing presets, when rendered before and after, then the pictures are the same.
    implemented_by: [F1]
    oracle:
      kind: prose-review
    failure: The button changes the height or font of the header.
```

## Chosen Approach

**Stack compliance:** NATIVE

- The button takes over the padding of the header cell, so the click target stays the same.
- aria-sort is left out where sorting is off, instead of saying none.

## Non-goals

- Limiting the number of rows (P3.T2), announcing the sort (P3.T4).

## Assumptions

- plan: ui-ux-audit#P3.T3

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
