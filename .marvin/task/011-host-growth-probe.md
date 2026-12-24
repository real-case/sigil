---
slug: host-growth-probe
type: feature
status: ready
created: 2026-12-24
tracker: .marvin/plan/ui-ux-audit/plan.md#P1.T4
supersedes: none
stack: typescript
risk: low
breaking: false
spike_required: false
test_command: npm test
contract_sha: e95048137e0ec504
---

# Host growth probe

## Goal

Give the owner a small MCP widget that shows whether a host frame follows content that grows after load, because the plan's "Show all" design depends on it.

## Context

- `TESTING.md:170` — path B, how a local server reaches Claude web.
- `src/resources/index.ts:46` — how the product serves widget HTML.

## Spec Contract

```yaml spec-contract
files:
  - id: F1
    path: scripts/host-probe/server.ts
    action: new
    intent: MCP server with one tool, over stdio or local HTTP; bundles the page in memory at start.
  - id: F2
    path: scripts/host-probe/probe.ts
    action: new
    intent: Connects to the host, grows the page and prints what the frame did.
  - id: F3
    path: scripts/host-probe/index.html
    action: new
    intent: The page with the two buttons and the readout.
  - id: F4
    path: specs/ui-ux-audit.md
    action: edit
    intent: Steps for the three hosts, and a table for the results.
contract:
  kind: cli
  signature: |
    tsx scripts/host-probe/server.ts [--http]
criteria:
  - id: AC1
    statement: Given a host that resizes its frame, when the page grows to 6000 px, then the readout says the frame follows and prints containerDimensions.
    implemented_by: [F1, F2, F3]
    oracle:
      kind: prose-review
    failure: The readout is taken before the host has resized the frame.
  - id: AC2
    statement: Given a host that caps its frame, when the page grows to 6000 px, then the readout says where the frame stops.
    implemented_by: [F2]
    oracle:
      kind: prose-review
    failure: The page reports its own height as the height of the frame.
  - id: AC3
    statement: Given the owner and three real hosts, when the steps are followed, then the table and the decision for expanded content are filled in.
    implemented_by: [F4]
    oracle:
      kind: prose-review
    failure: The decision is taken from the simulated host.
  - id: AC4
    statement: Given the new scripts, when the project is type-checked, then it passes.
    implemented_by: [F1, F2]
    oracle:
      kind: command
      ref: npm run typecheck
    failure: The probe drifts from the ext-apps API unnoticed.
no_oracle:
  reason: The question is how real hosts behave, which no test in this repository can answer.
```

## Chosen Approach

**Stack compliance:** NATIVE

- stdout is the MCP transport, so the bundler runs silent.
- AC1 and AC2 were checked against a simulated host in Chromium, over both transports; AC3 is open until the owner runs the steps.

## Non-goals

- Shipping the probe: `scripts/` is not in the published `files`.

## Assumptions

- plan: ui-ux-audit#P1.T4

## Open Questions

none

## Critic Verdict & Overrides

none — critic skipped
