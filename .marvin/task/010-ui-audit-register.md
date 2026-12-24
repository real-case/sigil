---
slug: ui-audit-register
type: feature
status: ready
created: 2026-12-24
tracker: .marvin/plan/ui-ux-audit/plan.md#P1.T3
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: 27fc44dadc146fb0
---

# UI/UX findings register

## Goal

Keep every known UI defect in one list with a severity, evidence and a status, and have a test hold it to the widget registry and the check baseline.

## Context

- `src/registry.ts:23` — `WIDGETS`, the widget set.
- `scripts/ui-check/baseline.ts:16` — the entry shape the register maps to.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: specs/ui-ux-audit.md
    action: new
    intent: The findings per widget and per shared state, the host growth table and the empty manual protocol.
  - id: F2
    path: src/__tests__/ui-audit-register.test.ts
    action: new
    intent: Covers AC1 to AC3; carries the pending list for the four widgets of pull requests 77 to 80.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given the register, when compared with the registry, then every registered widget that is not pending has a section and a protocol row.
    implemented_by: [F1, F2]
    oracle:
      kind: test
      ref: src/__tests__/ui-audit-register.test.ts::has a section for every registered widget and for nothing else
      run: npx vitest run src/__tests__/ui-audit-register.test.ts
    failure: A new widget ships without ever being audited.
  - id: AC2
    statement: Given the baseline, when compared with the register, then every entry maps to a finding and no open finding names a defect that is gone.
    implemented_by: [F1, F2]
    oracle:
      kind: test
      ref: src/__tests__/ui-audit-register.test.ts::has a finding that is not fixed for every baseline entry
      run: npx vitest run src/__tests__/ui-audit-register.test.ts
    failure: A regression is hidden by regenerating the baseline.
  - id: AC3
    statement: Given any finding, when the test reads it, then it has a unique id, a severity, evidence and a status, and a closed one has a link or reason.
    implemented_by: [F1, F2]
    oracle:
      kind: test
      ref: src/__tests__/ui-audit-register.test.ts::gives every finding a unique id, a severity, evidence and a status
      run: npx vitest run src/__tests__/ui-audit-register.test.ts
    failure: A finding is closed with nothing to show for it.
```

## Chosen Approach

**Stack compliance:** NATIVE

- The Checks column holds the rule and element of the baseline with tile numbers left out, so one row covers many states.
- The test was watched failing on an unmapped baseline entry and on a renamed section.

## Non-goals

- Fixing any finding; the manual audit (phase 7).

## Assumptions

- plan: ui-ux-audit#P1.T3

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
