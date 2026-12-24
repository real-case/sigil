# Plan Critique: ui-ux-audit

(Transcribed by the planner with shortened evidence; ids, classes, fixes and counts are the critic's.)

**Verdict:** BLOCK
**Pass:** 1
**Snapshot:** plan.md 3dd598c6cb51e7b082a32adb3829f30c87ec8a64 · plan.json c146af05e9657b61341a755afd1814f66cdc9c3c

## Blockers

- **B1 [intent · unprovable]** P1.T4 and AC-14 use an expand control that P2.T2/P2.T3 build later; on `dev` the table draws every row, and nothing reads or shows `containerDimensions`. — AC-14, P1.T4, P1 exit
  Fix: add a throwaway or dev-only probe that grows on click and prints `containerDimensions`; reword AC-14. Ripple: P1.T4 files, A5, D2, P1 goal, section 9
- **B2 [delivery · unprovable]** P3.T3 (twenty stages), P3.T4 (long cohort lists) and P3.T5 (many lanes) verify with `npm run test:ui`, which renders sandbox presets only; presets have about 5 stages, 10 cohorts, 12 items. A 20-stage funnel is about 1106 px today and the check would stay green.
  Fix: add a schema-maximum preset for every widget whose height grows with its data and show each failing first. Ripple: 0.4, 0.5, AC-2, AC-7, P2.T1, A6, glossary
- **B3 [intent · incomplete]** FR-4 covers any widget with many items, but distribution (12 groups, about 1160 px), info-card (20 items, "unchanged"), stat-panel (no maximum) and matrix heatmap (8 px per row, no limit) have no task.
  Fix: assign each a bounding task or have the owner exclude it by name. Ripple: FR-4, AC-7, D2, P2.T2, P3.T6, P3.T7
- **B4 [delivery · unprovable]** The bare route cannot turn on drill-down, so table rows never get roving focus (`TableView.tsx:291`) and AC-8's keyboard clause and AC-12's count cannot be exercised.
  Fix: a host-message parameter reusing `fakeHost`; require it for AC-8, AC-12 and menu cases. Ripple: 4.2, 4.4, P1.T1, P2.T3, P2.T7, matrix size
- **B5 [intent · incomplete]** FR-5 says the result of every action is announced; AC-9 and AC-10 cover only sorting, scrolling and copy. `MarkMenu.tsx:99` discards the result of `channel.ask`, which is `false` on refusal, error or a message in flight.
  Fix: extend AC-10 and P2.T5 to follow-ups; state what filter and Show all announce. Ripple: section 5, 0.4, 8, B4's parameter
- **B6 [delivery · incomplete]** No task rebuilds the baseline when the stack lands, so `npm run test:ui` is red for unrelated reasons from the first phase 2 pull request.
  Fix: a first phase 2 task that regenerates the baseline on the merged stack and reconciles the register. Ripple: plan.json, section 7, P1.T3, P2.T1

## Warnings

- **W1 [intent]** O1 to O15 are neither listed nor linked in the plan. — P1.T3
- **W2 [operations]** "Required check" names no branch; the only ruleset targets `main` and hard-codes `verify` (`scripts/setup-branch-workflow.sh`); script and admin-account lesson missing. — P3.T9
- **W3 [delivery]** P2.T7 cannot clear `line-facets` (seven stops) before P3.T9, which also mixes three changes. — P2.T7, P3.T9
- **W4 [intent]** "Empty baseline" against three emptied rules; nobody owns the remaining axe findings. — P3 goal, P3.T9
- **W5 [grounding]** Pie already folds its tail; P2.T2 does not say how the two controls combine. — P2.T2

## Further warnings

- **W6 [delivery]** No task takes AC-19's "before" captures.
- **W7 [intent]** "#75 before P1.T1" contradicts "phase 1 may start at once".
- **W8 [intent]** Height budget follows viewport width; tiles are narrower.
- **W9 [data]** Baseline key has no count; identical labels hide regressions.
- **W10 [delivery]** `CLAUDE.md` never points to `ui-rules.md` or `test:ui`.

## Questions for the user

- **Q1** Copy PNG drops collapsed rows silently: export all, export visible with an "n of N" note, or accept.
- **Q2** Bound info-card and stat-panel too, or exclude them from FR-4?

## Coverage

- 1 intent — findings (B1, B3, B5, W1, W4, W7, W8)
- 2 grounding — findings (W5)
- 3 data — findings (W9)
- 4 operations — findings (W2, Q1)
- 5 delivery — findings (B2, B4, B6, W3, W6, W10)

**Counts:** blockers 6 · warnings 10 · missed 0 · introduced 0
