# Challenge brief: D3

- Requirements served: FR-3 (values never cut, long labels end in an ellipsis with full text reachable, labels never overlap, from 320 px); FR-5 (keyboard and announcements); FR-6 (contrast); FR-7 (few tab stops).
- Constraints: 15 widgets; about half are Recharts-based and half draw their own SVG; shared primitives live in `src/widgets/shared/` (ValueLegend, Toolbar, ChartHeader, chart-text, roving-focus, styles.css); each widget ships as its own bundle.
- Chosen option: automated check first, then shared fixes, then a manual audit.
- Decision: a defect that repeats across widgets is fixed once in `src/widgets/shared/` (for example one label-fitting helper and one collapsible legend); per-widget fixes cover only what is left.
- Alternatives considered: fix each widget on its own (small, independent changes; rules diverge, same decision repeated). Wrap or replace Recharts axes and legends with one own layer everywhere (one behaviour; a rewrite).
