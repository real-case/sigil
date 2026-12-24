# Options

## Option A: audit everything, then fix

Complete the manual and automated audit of all 15 widgets first, agree the register with the owner, then fix by severity.

- Fit: matches the existing manual checklist (`TESTING.md` A5). Coverage: all requirements, FR-1 last.
- Effort: medium. Known defects wait for the whole audit.
- Risk: manual findings go stale while fixes land; nothing stops a fixed defect from returning. Hard to undo: nothing.

## Option B: automated check first, then shared fixes, then the manual audit (recommended)

Build a browser check over the sandbox presets. Its first run is the first half of the audit and produces the register's baseline. Fix the defects it proves, in shared components where they repeat. Then audit by hand what a machine cannot judge, and fix those findings.

- Fit: 118 presets already exist; the scout sweep showed the method works (354 renders). Coverage: all requirements.
- Effort: medium to large, most of it in phases 1 and 2.
- Risk: geometric checks can give false positives; a browser joins CI. Hard to undo: the collapse behaviour users come to expect.

## Option C: one widget at a time

Each pull request audits one widget and fixes everything found in it.

- Fit: small reviews. Coverage: FR-3 to FR-7 repeated per widget; FR-1 absent. This is the minimal option only if FR-1 is dropped.
- Effort: large: legend, header, toolbar and label rules are shared by up to 15 widgets and would be decided repeatedly.
- Risk: inconsistent rules between early and late widgets. Hard to undo: diverging per-widget fixes.

## Comparison

| Criterion | A | B | C |
|---|---|---|---|
| First visible fix | after the full audit | phase 2 | first pull request |
| Protection against regressions | none until the end | from phase 1 | none |
| Consistency across widgets | good | good | weak |
| New tooling | optional | browser check in CI | none |

Recommendation: B, taken as an assumption (plan A1). A wins if no browser may join CI. C wins if only two or three widgets matter.

## Key decisions in option B

- **D1** The check is a Playwright script with axe over the sandbox, asserting geometry, not comparing screenshots.
- **D2** Long content collapses to a first portion with a "Show all N" control inside the widget; no inner scroll area and no new payload field.
- **D3** A defect that repeats across widgets is fixed in `src/widgets/shared/`; per-widget fixes cover only what is left.
- **D4** Work starts from `dev` after pull requests #77 to #80 are merged.
