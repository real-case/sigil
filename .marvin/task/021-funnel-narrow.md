---
slug: funnel-narrow
type: feature
status: ready
created: 2026-12-25
tracker: .marvin/plan/ui-ux-audit/plan.md#P4.T3
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: 9da02c6659f534d0
---

# Funnel at narrow widths

## Goal

Show every stage value and drop-off line whole at 320 px in both orientations.

## Context

- `src/widgets/funnel/FunnelView.tsx` — reserved a fixed 132 px for the values, drew the drop-off text whatever its length and cut it at the edge.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/widgets/funnel/FunnelView.tsx
    action: edit
    intent: Names and values above the bar when there is no room beside it; the fullest drop-off text that fits; tilted names under columns.
  - id: F2
    path: src/widgets/shared/CategoryTick.tsx
    action: edit
    intent: Usable outside Recharts.
  - id: F3
    path: scripts/ui-check/baseline.json
    action: edit
    intent: Fixed entries removed.
  - id: F4
    path: specs/ui-ux-audit.md
    action: edit
    intent: FUN-1, FUN-2, FUN-3 and DASH-9 fixed.
  - id: F5
    path: src/__tests__/ui-audit-register.test.ts
    action: edit
    intent: Unchanged; the oracle of AC3.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given every funnel preset, when drawn at 320, 480 and 768 px in both themes, then no text is cut, overlaps or is shortened without its full form.
    implemented_by: [F1, F2, F3]
    oracle:
      kind: command
      ref: npm run test:ui -- --widget funnel
    failure: A percentage loses its last digits and reads as another number.
  - id: AC2
    statement: Given a funnel tile in a dashboard, when drawn at 320, 480 and 768 px, then its text is whole too.
    implemented_by: [F1, F3]
    oracle:
      kind: command
      ref: npm run test:ui -- --widget dashboard
    failure: The tile is narrower than any viewport checked alone.
  - id: AC3
    statement: Given the funnel findings, when the register is compared with the baseline, then none is open that the check no longer sees.
    implemented_by: [F3, F4]
    oracle:
      kind: test
      ref: src/__tests__/ui-audit-register.test.ts::keeps no finding open whose defect the check no longer sees
      run: npx vitest run src/__tests__/ui-audit-register.test.ts
    failure: The register keeps a defect that is gone.
```

## Chosen Approach

**Stack compliance:** NATIVE

- A number is never cut: a drop-off line loses the time first, then the lost count, then words.
- Narrow columns round shares to whole per cent; the exact share stays in the tooltip and the accessible name.

## Non-goals

- The height of 20 stages: P5.T1.

## Assumptions

- plan: ui-ux-audit#P4.T3

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
