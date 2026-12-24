# Challenge — D4: nothing starts until #77 to #80 are merged

(Condensed by the planner from the challenger's report; the verdict and conditions are unchanged.)

**Verdict:** reconsider. The gate is right for widget and shared fixes and too wide for the automated check.

- Strongest alternative: gate by file overlap. The stack leaves `package.json`, the lockfile, `.storybook/` and `.github/` untouched, so tooling can start from `dev` now.
- Hidden assumptions: #77 to #80 do not target `dev`; #77 targets the already merged branch of #76 and the rest target each other, so merging them as configured does not reach `dev`; `verify` has never run on them, and `workflow_dispatch` can run it; there is no merge conflict with `dev` today.
- Hedge: verify the head of #80, land bottom-up with merge commits after retargeting, test the exit with `git merge-base --is-ancestor`; report-only check until the shared fixes land; a date after which the owner chooses another route. Settle dependabot #75 first.
- Outcome: switched. D4 now gates only changes to widgets, shared UI and schemas.
