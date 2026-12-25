---
slug: payload-compat-pin
type: feature
status: ready
created: 2026-12-24
tracker: .marvin/plan/ui-ux-audit/plan.md#P2.T4
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: 718f3f5f2bb67f21
---

# Payload compatibility pin

## Goal

Fail when a payload that works today stops working or changes its meaning.

## Context

- `src/__tests__/tile-parity.test.ts` — the same check for hand-written payloads, without frozen results.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/__tests__/payload-compat.test.ts
    action: new
    intent: Run every saved payload through its tool and its guard.
  - id: F2
    path: src/__tests__/fixtures/payloads
    action: new
    intent: Every sandbox preset with what its tool returned, one file per widget.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given a saved payload, when it goes through its tool, then it is accepted.
    implemented_by: [F1, F2]
    oracle:
      kind: test
      ref: src/__tests__/payload-compat.test.ts::%s payloads keep working
      run: npx vitest run src/__tests__/payload-compat.test.ts
    failure: A stricter field rejects payloads that saved chats still hold.
  - id: AC2
    statement: Given a saved payload, when its tool returns, then the result equals the saved one and the guard accepts both.
    implemented_by: [F1, F2]
    oracle:
      kind: test
      ref: src/__tests__/payload-compat.test.ts::%s payloads keep working
      run: npx vitest run src/__tests__/payload-compat.test.ts
    failure: A changed default redraws an old chart in a new way.
  - id: AC3
    statement: Given the registry, when a widget is added, then the test names it until it has a fixture file.
    implemented_by: [F1, F2]
    oracle:
      kind: test
      ref: src/__tests__/payload-compat.test.ts::covers every registered widget
      run: npx vitest run src/__tests__/payload-compat.test.ts
    failure: A new widget is never pinned.
```

## Chosen Approach

**Stack compliance:** NATIVE

- Seen failing on an optional funnel field made required, and on a changed default of the pie variant.
- The fixtures are not regenerated from the presets, or a change to both would pass.

## Non-goals

- Fixtures for presets added later.

## Assumptions

- plan: ui-ux-audit#P2.T4

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
