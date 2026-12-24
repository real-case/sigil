# Challenge — D1: Playwright and axe over the sandbox, geometry not screenshots

(Condensed by the planner from the challenger's report; the verdict and conditions are unchanged.)

**Verdict:** holds if label loss in JavaScript is asserted separately from DOM geometry, SVG contrast is not delegated to axe, and a spike shows the matrix fits the CI budget.

- Strongest alternative: the same script over a static Storybook build. It loses on "every preset": `heatmap-diverging` has no story (118 presets, 117 stories).
- Hidden assumptions: axe reads CSS `color`, not SVG `fill`, so chart labels are unchecked; the sandbox stage is not equal to a real viewport of that width and `overflow: hidden` masks spill; `MarkMenu` clamps to `window.innerWidth`; "excess" height and tab stops had no defined limit; drill-down is off by default.
- Hedge: a bare route rendering only the view, real viewport widths, one seeded defect per detector, stable baseline keys without pixel values, stale entries fail, separate non-required CI job until stable.
