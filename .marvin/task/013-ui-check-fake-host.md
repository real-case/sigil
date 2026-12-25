---
slug: ui-check-fake-host
type: feature
status: ready
created: 2026-12-24
tracker: .marvin/plan/ui-ux-audit/plan.md#P2.T2
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: 5852141aed7624fc
---

# Simulated host in the UI check

## Goal

Let the check see what only exists when a host takes follow-up questions, starting with the extra tab stops of clickable marks.

## Context

- `src/widgets/sandbox/Sandbox.tsx` — held the only stand-in host, private to the interactive sandbox.
- `src/widgets/shared/follow-up.ts` — the interface a host has to satisfy.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: src/widgets/sandbox/fake-host.ts
    action: new
    intent: The stand-in host with modes none, accept, refuse and busy.
  - id: F2
    path: src/widgets/sandbox/BarePreset.tsx
    action: edit
    intent: The host parameter of the bare route, and a fixture whose seventh tab stop needs a host.
  - id: F3
    path: src/widgets/sandbox/Sandbox.tsx
    action: edit
    intent: Use the shared stand-in host.
  - id: F4
    path: scripts/ui-check/run.ts
    action: edit
    intent: One extra state per preset with a host that accepts, counted for tab stops; the host fixture.
  - id: F5
    path: src/__tests__/fake-host.test.ts
    action: new
    intent: Covers AC1.
contract:
  kind: none
criteria:
  - id: AC1
    statement: Given each mode, when a question is asked, then the channel is absent, takes it, reports a refusal, or drops a second one while the first is in flight.
    implemented_by: [F1, F5]
    oracle:
      kind: test
      ref: src/__tests__/fake-host.test.ts::drops a second question while a busy host holds the first
      run: npx vitest run src/__tests__/fake-host.test.ts
    failure: A mode that behaves like another makes later interaction cases prove nothing.
  - id: AC2
    statement: Given a tab stop that exists only with a host, when the fixtures run, then it is reported with the host and not without it.
    implemented_by: [F2, F4]
    oracle:
      kind: command
      ref: npm run test:ui -- --fixtures
    failure: The host never reaches the widget and every count stays the same.
  - id: AC3
    statement: Given the interactive sandbox, when Host message is switched on, then drill-down works as before.
    implemented_by: [F3]
    oracle:
      kind: prose-review
    failure: Moving the host out breaks the message log.
```

## Chosen Approach

**Stack compliance:** NATIVE

- Only tab stops are kept from the state with a host. Its layout is the one already checked without a host.

## Non-goals

- Interaction cases for refuse and busy, which come with the fixes in phase 3.

## Assumptions

- plan: ui-ux-audit#P2.T2

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
