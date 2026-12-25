---
slug: stat-card-width
type: feature
status: ready
created: 2026-12-25
tracker: .marvin/plan/ui-ux-audit/plan.md#P4.T6
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: db73d8dbfa3ec0cd
---

# Stat cards in narrow tiles

## Goal

Show the value and the badge of every stat card whole at 320 px, standalone and in a dashboard tile.

## Context

- `src/widgets/stat-panel/StatPanelView.tsx` — kept the number of columns the payload asked for at any width, and cards clip what does not fit.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/widgets/stat-panel/card-columns.ts
    action: new
    intent: Width a card needs and how many fit.
  - id: F2
    path: src/widgets/stat-panel/StatPanelView.tsx
    action: edit
    intent: Use it.
  - id: F3
    path: src/__tests__/stat-columns.test.ts
    action: new
    intent: Covers AC1 and AC2.
  - id: F4
    path: scripts/ui-check/baseline.json
    action: edit
    intent: Fixed entries removed.
  - id: F5
    path: specs/ui-ux-audit.md
    action: edit
    intent: STAT-1 and DASH-2 fixed.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given a panel where a value would not fit its card, when laid out, then there are fewer columns.
    implemented_by: [F1, F2, F3]
    oracle:
      kind: test
      ref: src/__tests__/stat-columns.test.ts::drops to fewer columns when a value would not fit, and never below one
      run: npx vitest run src/__tests__/stat-columns.test.ts
    failure: 612,000 reads 612,00.
  - id: AC2
    statement: Given a panel where every card fits, when laid out, then it keeps the columns the payload asked for.
    implemented_by: [F1, F3]
    oracle:
      kind: test
      ref: src/__tests__/stat-columns.test.ts::keeps the columns asked for while every card fits
      run: npx vitest run src/__tests__/stat-columns.test.ts
    failure: Wide layouts change without a reason.
  - id: AC3
    statement: Given every stat-panel and dashboard preset, when drawn at 320, 480 and 768 px, then no value, unit or badge is cut.
    implemented_by: [F2, F4, F5]
    oracle:
      kind: command
      ref: npm run test:ui
    failure: The card in a tile is narrower than any standalone one.
```

## Chosen Approach

**Stack compliance:** NATIVE

- The columns drop one at a time, not straight to one: six short values still make two columns at 320 px.
- A value wider than the whole panel wraps as a last resort.

## Non-goals

- The height of many cards: P5.T5.

## Assumptions

- plan: ui-ux-audit#P4.T6

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
