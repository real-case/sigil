---
slug: ui-check-baseline
type: feature
status: ready
created: 2026-12-24
tracker: .marvin/plan/ui-ux-audit/plan.md#P1.T2
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: 339ea34e44549ad5
---

# UI check: full matrix, baseline and CI job

## Goal

Run the UI check over every sandbox preset and fail only on a defect that is not already known, so new regressions are caught while the known ones wait for their fix.

## Context

- `scripts/ui-check/run.ts:1` — the command from P1.T1, which covered six presets.
- `.github/workflows/ci.yml:13` — the `verify` job, which stays as it is.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: scripts/ui-check/baseline.ts
    action: new
    intent: Entry shape, counting, comparison and stable serialisation; pure functions.
  - id: F2
    path: scripts/ui-check/baseline.json
    action: new
    intent: The defects known today, one entry per line.
  - id: F3
    path: scripts/ui-check/run.ts
    action: edit
    intent: Visit every preset in WIDGET_ENTRIES at three widths and two themes, compare with the baseline, and add --widget and --update-baseline.
  - id: F4
    path: src/__tests__/ui-check-baseline.test.ts
    action: new
    intent: Covers AC1.
  - id: F5
    path: .github/workflows/ci.yml
    action: edit
    intent: The ui-check job, separate from verify.
  - id: F6
    path: CLAUDE.md
    action: edit
    intent: List the command and the baseline rule.
contract:
  kind: cli
  signature: |
    npm run test:ui [-- --fixtures | --widget <name> | --update-baseline]
criteria:
  - id: AC1
    statement: Given a baseline, when a finding is new, more frequent or gone, then the comparison reports it as added or stale, and a less frequent one only as fewer.
    implemented_by: [F1, F4]
    oracle:
      kind: test
      ref: src/__tests__/ui-check-baseline.test.ts::flags a known finding that occurs more often
      run: npx vitest run src/__tests__/ui-check-baseline.test.ts
    failure: Comparing keys without counts lets a second overlap hide behind the first.
  - id: AC2
    statement: Given unchanged code, when the check runs twice, then both runs match the baseline and cover presets times six states.
    implemented_by: [F2, F3]
    oracle:
      kind: command
      ref: npm run test:ui -- --widget table
    failure: Pixel values in an entry change between machines.
  - id: AC3
    statement: Given a pull request into dev, when CI runs, then ui-check finishes within five minutes, browser install included, and is not a required check.
    implemented_by: [F5, F6]
    oracle:
      kind: prose-review
    failure: The job is part of verify, so a flaky run blocks every merge.
```

## Chosen Approach

**Stack compliance:** NATIVE

- A baseline entry carries no measured value; what was seen is printed from the current run.
- A state that fails to render fails the run and blocks a baseline update: no findings is not the same as clean.
- Rejected: failing on a lower count, because it turns every partial fix into a red run.

## Non-goals

- Making the job required (P6.T3), the findings register (P1.T3), any fix to a widget.

## Assumptions

- plan: ui-ux-audit#P1.T2

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
