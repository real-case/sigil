# Challenge brief: D4

- Requirements served: FR-1 to FR-11 across all 15 widgets, NFR-1.
- Constraints: `dev` has 11 widgets; four more and many changes to bar, line, heatmap, dashboard live in four stacked draft pull requests, #77 to #80 (113 files, +11109/-383 against `dev`), open since 2026-11-19 and awaiting the owner; CI runs only on pull requests into `dev` or `main`, so it does not run on the stacked ones above #77; every pull request targets `dev`.
- Chosen option: automated check first, then shared fixes, then a manual audit.
- Decision: no audit work starts until #77 to #80 are merged into `dev`; every task then branches from `dev`.
- Alternatives considered: stack the audit work on #80 (starts now; a fifth to twentieth layer on an unreviewed stack, no CI). Start on `dev` now and port (starts now; conflicts with the stack, four widgets missing). Start only tooling and the manual audit now, fixes later.
