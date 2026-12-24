# Plan Critique: ui-ux-audit

(Transcribed by the planner with shortened evidence; ids, classes, fixes and counts are the critic's.)

**Verdict:** BLOCK
**Pass:** 2
**Snapshot:** plan.md 40fd030cfef8b7fb1cab9892150793e4a34c92b0 · plan.json 1f2d70346c53a6d8ccd599e99e9051f7954a0e79

## Ledger

- B1 fixed · B2 still-open (two named presets open under budget) · B3 fixed · B4 fixed (placement creates B10) · B5 fixed · B6 fixed
- W1 to W4 fixed · W5 fixed but the rule is wrong (B8) · W6 to W10 fixed

## Blockers

- **B2 [delivery · unprovable]** P2.T2 requires each preset to appear as a height finding; a 12-group box plot (about 650 px) and a 60-row matrix (about 680 px) open under 720 px. — P2.T2, AC-7
  Fix: size presets from layout constants (for example 200 matrix rows) and exempt the box variant with its computed maximum. Ripple: P5.T1, P5.T2, AC-7, AC-20, glossary, A6
- **B7 [intent · incomplete] [introduced]** D7 says every growing widget is bounded, but the calendar heatmap (one block per year) and horizontal multi-series bars (plot to 640 px) have no preset or task. — D7, FR-4, P2.T2, P5.T1
  Fix: add a preset for each, calendar years to P5.T1, and a task or lower cap for the multi-series plot. Ripple: P3.T1, AC-7, AC-20, 0.4
- **B8 [intent · wrong-behaviour] [introduced]** Pie with 60 slices and `maxSegments: 50` shows "Other" plus an unbounded 50-row legend. — P3.T1
  Fix: bound the pie legend by height in every case and define how "Show all N" and "Other" combine. Ripple: D2, AC-7, AC-8, P2.T2
- **B9 [grounding · unprovable] [introduced]** AC-20 copies the PNG of a faceted line chart, which has no Copy PNG and draws one SVG per panel. — AC-20, P5.T2
  Fix: drop facets from AC-20 or compose all panels into one image. Ripple: NFR-2, D7, P5.T2
- **B10 [grounding · incomplete] [introduced]** P1.T1 moves `fake-host.ts` out of `Sandbox.tsx`, but `dev` has no `fakeHost` or `follow-up.ts` before the stack. — P1.T1, 4.4, P1 goal, D4
  Fix: move the `host` parameter to phase 2. Ripple: 0.4, 4.2, 4.4, P2.T1, P3.T2, P3.T4
- **B11 [delivery · contradiction] [introduced]** P1.T3's test makes the stack's pull requests red in `verify`, while section 7 needs them merged first. — P1.T3, P2.T1, section 7, AC-4
  Fix: an explicit pending list with the four names, emptied by P2.T1. Ripple: AC-4, P1 exit, section 7, D4

## Warnings

- **W11 [operations]** P5.T7's script skips an existing ruleset; `main` without a `ui-check` job would block hotfixes. — P5.T7
- **W12 [delivery]** P2 and P5 exits do not cover all of their goals. — P2, P5
- **W13 [delivery]** Re-measuring the time budget is only in section 9; extra passes are not in A6. — section 9, A6
- **W14 [data]** The matrix's host mode is unstated and the baseline key has no host field. — 4.3, AC-12
- **W15 [delivery]** P5.T1 combines three layout decisions. — P5.T1

## Further warnings

- **W16 [operations]** P1.T4 does not say how Claude web reaches a local server.

## Questions for the user

- **Q3** Should a faceted line chart gain Copy PNG, or stay without it?

## Coverage

- 1 intent — findings (B7, B8)
- 2 grounding — findings (B9, B10)
- 3 data — findings (W14)
- 4 operations — findings (W11, W16)
- 5 delivery — findings (B2, B11, W12, W13, W15)

**Counts:** blockers 6 · warnings 6 · missed 0 · introduced 5
