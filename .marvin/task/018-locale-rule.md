---
slug: locale-rule
type: feature
status: ready
created: 2026-12-25
tracker: .marvin/plan/ui-ux-audit/plan.md#P3.T6
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: 61214f62c33fcbf9
---

# One locale rule for numbers

## Goal

Make one number read the same in every widget and on every host.

## Context

- `src/widgets/shared/chart-text.ts` — already formatted in en-US for most charts.
- The stat-panel, map, heatmap and colour legend used the language of the browser, and treemap tiles printed raw numbers.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/widgets/shared/chart-text.ts
    action: edit
    intent: The only module that formats numbers.
  - id: F2
    path: src/widgets/stat-panel/StatPanelView.tsx
    action: edit
    intent: Use it.
  - id: F3
    path: src/widgets/map/MapView.tsx
    action: edit
    intent: Use it.
  - id: F4
    path: src/widgets/heatmap
    action: edit
    intent: Use it.
  - id: F5
    path: src/widgets/treemap/TreemapView.tsx
    action: edit
    intent: Use it for tile values.
  - id: F6
    path: src/widgets/shared/color-scale.tsx
    action: edit
    intent: Use it.
  - id: F7
    path: src/__tests__/locale-rule.test.ts
    action: edit
    intent: Covers AC2 and AC3.
  - id: F8
    path: scripts/ui-check/run.ts
    action: edit
    intent: Draw every preset for a German reader in Tokyo and compare the text.
  - id: F9
    path: specs/ui-ux-audit.md
    action: edit
    intent: STATE-3 fixed.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given a browser set to de-DE in another time zone, when every preset renders, then all text and labels are the same as in en-US.
    implemented_by: [F1, F2, F3, F4, F5, F6, F8]
    oracle:
      kind: command
      ref: npm run test:ui
    failure: One forgotten formatter writes 1.234 for 1,234.
  - id: AC2
    statement: Given the widget sources, when scanned, then only chart-text formats numbers.
    implemented_by: [F1, F7]
    oracle:
      kind: test
      ref: src/__tests__/locale-rule.test.ts::formats numbers in one module only
      run: npx vitest run src/__tests__/locale-rule.test.ts
    failure: A new widget brings its own formatter.
  - id: AC3
    statement: Given the widget sources, when scanned, then nothing asks the browser for its locale.
    implemented_by: [F7]
    oracle:
      kind: test
      ref: src/__tests__/locale-rule.test.ts::never formats with the browser's own locale
      run: npx vitest run src/__tests__/locale-rule.test.ts
    failure: Text that shows on hover only escapes the browser check.
```

## Chosen Approach

**Stack compliance:** NATIVE

- Table cells stay as given: a year or an id is a number too, and must not gain a separator.

## Non-goals

- Translating anything, or following the locale of the host.

## Assumptions

- plan: ui-ux-audit#P3.T6

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
