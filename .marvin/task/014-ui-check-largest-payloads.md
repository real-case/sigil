---
slug: ui-check-largest-payloads
type: feature
status: ready
created: 2026-12-24
tracker: .marvin/plan/ui-ux-audit/plan.md#P2.T3
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: 416bb057c5c94918
---

# Presets with the largest payloads

## Goal

Show in the baseline how high each widget gets at the schema maximum, before phase 4 and 5 bound it.

## Context

- `src/shared/schemas.ts` — the limits.
- `src/widgets/sandbox/datasets/` — the presets that the check, Storybook and the sandbox share.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/widgets/sandbox/datasets
    action: edit
    intent: Fifteen presets named *-max*.
  - id: F2
    path: src/widgets
    action: edit
    intent: A Storybook story for each, and the missing one for heatmap-diverging.
  - id: F3
    path: scripts/ui-check/run.ts
    action: edit
    intent: axe at 320 px only.
  - id: F4
    path: scripts/ui-check/detectors.ts
    action: edit
    intent: An option to leave axe out.
  - id: F5
    path: scripts/ui-check/baseline.json
    action: edit
    intent: The new findings.
  - id: F6
    path: specs/ui-ux-audit.md
    action: edit
    intent: Findings for them, and the note on the box plot.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given the largest preset of each widget whose height follows its data, when the check runs, then it is reported as a height finding, except the 12-group box plot, which fits.
    implemented_by: [F1, F5]
    oracle:
      kind: command
      ref: npm run test:ui
    failure: A preset stays under the budget and a fix is never measured.
  - id: AC2
    statement: Given axe at one width, when the baseline is compared with the one before, then no kind of finding is lost.
    implemented_by: [F3, F4]
    oracle:
      kind: prose-review
    failure: A rule that only fails on wide frames goes unseen.
  - id: AC3
    statement: Given the new baseline, when compared with the register, then every entry has a finding.
    implemented_by: [F5, F6]
    oracle:
      kind: command
      ref: npx vitest run src/__tests__/ui-audit-register.test.ts
    failure: New defects are accepted without being written down.
```

## Chosen Approach

**Stack compliance:** NATIVE

- axe moves to one width per theme, the first step the plan names for a check that gets too slow: 167 s became 117 s for 924 states.
- The ten-year calendar has one day a week, enough to draw every year without thousands of cells.

## Non-goals

- Bounding any widget.

## Assumptions

- plan: ui-ux-audit#P2.T3

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
