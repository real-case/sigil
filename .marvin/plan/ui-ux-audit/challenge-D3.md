# Challenge — D3: repeated defects are fixed once in src/widgets/shared/

(Condensed by the planner from the challenger's report; the verdict and conditions are unchanged.)

**Verdict:** holds if the label helper takes available pixels rather than characters, each widget supplies its width and handles its own collisions as planned work, and every shared change is re-checked on all consumers.

- Strongest alternative: fix two unlike widgets locally, then extract. Eight copies of the truncate one-liner show why separate fixes fail.
- Hidden assumptions: bar, line, pie and scatter have no measured width; character-width estimates already differ (7.4, 7.2, 7); the legend gives no way to read a cut name; PNG export serialises the SVG alone, so plot labels must be fitted in SVG text; info-card uses `ValueLegend` as a ranking, where collapsing could hide content.
- Hedge: try the helper on vertical bar and treemap first; collapse is opt-in on `ValueLegend`.
