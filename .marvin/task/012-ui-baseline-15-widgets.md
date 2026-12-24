---
slug: ui-baseline-15-widgets
type: feature
status: ready
created: 2026-12-24
tracker: .marvin/plan/ui-ux-audit/plan.md#P2.T1
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: 46c4fe43c32fb2d2
---

# Baseline and register for all 15 widgets

## Goal

Bring the check baseline and the findings register up to the widget set that pull requests 77 to 80 put into `dev`, so that the first fix is measured against the real state.

## Context

- `scripts/ui-check/run.ts` — the matrix and the count of drawn tiles, which did not know dashboard sections.
- `src/__tests__/ui-audit-register.test.ts` — the pending list to empty.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: scripts/ui-check/baseline.json
    action: edit
    intent: The defects of the 15 widgets.
  - id: F2
    path: specs/ui-ux-audit.md
    action: edit
    intent: Sections for funnel, info-card, distribution and timeline; findings for every added entry; defects that pull request 80 removed set to fixed.
  - id: F3
    path: src/__tests__/ui-audit-register.test.ts
    action: edit
    intent: Empty pending list.
  - id: F4
    path: scripts/ui-check/run.ts
    action: edit
    intent: Count the tiles inside dashboard sections.
  - id: F5
    path: scripts/ui-check/detectors.ts
    action: edit
    intent: Two false alarms, an unfilled arc taken for a mark and a halo ignored by the contrast rule.
  - id: F6
    path: scripts/ui-check/fixtures.ts
    action: edit
    intent: A seeded and clean pair for each of the two.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given the 15 widgets, when the check runs, then every state renders and the findings match the baseline.
    implemented_by: [F1, F4]
    oracle:
      kind: command
      ref: npm run test:ui
    failure: A dashboard with sections fails the tile count and blocks every run.
  - id: AC2
    statement: Given the baseline, when compared with the register, then every entry has a finding and no widget is pending.
    implemented_by: [F2, F3]
    oracle:
      kind: test
      ref: src/__tests__/ui-audit-register.test.ts::has a finding that is not fixed for every baseline entry
      run: npx vitest run src/__tests__/ui-audit-register.test.ts
    failure: The defects of the new widgets are accepted without anyone writing them down.
  - id: AC3
    statement: Given a gauge value inside its arc or a label with a halo, when the detectors run, then neither is reported, and the seeded copies are.
    implemented_by: [F5, F6]
    oracle:
      kind: command
      ref: npm run test:ui -- --fixtures
    failure: Skipping too many shapes hides labels that really run off their mark.
```

## Chosen Approach

**Stack compliance:** NATIVE

- The two false alarms are fixed in the detectors rather than recorded, so the register holds real defects only.
- The "before" captures are kept outside the repository, because they are 3 MB of images that nothing reads.

## Non-goals

- Any fix to a widget; presets with the largest payloads (P2.T3).

## Assumptions

- plan: ui-ux-audit#P2.T1

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
