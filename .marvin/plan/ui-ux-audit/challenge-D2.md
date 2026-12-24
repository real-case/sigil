# Challenge — D2: first portion plus "Show all N", no inner scroll, no payload field

(Condensed by the planner from the challenger's report; the verdict and conditions are unchanged.)

**Verdict:** holds if the rule also covers widgets whose height comes from drawn rows, the portion follows a height budget, and hosts accept growth after load.

- Strongest alternative: a bounded scroll region for the table. It loses as the default: hidden rows are not counted and the wheel is trapped in a chat.
- Hidden assumptions: host growth is unknown (`containerDimensions.maxHeight` exists, no widget reads it); roving focus uses the full row count, so End would focus an unrendered row; expanding a legend still creates one tab stop per row; `ValueLegend` keys state by position; CSV already exports only filtered rows; the wide side legend already scrolls at 420 px.
- Hedge: one shared helper (count, row height, budget), reset on payload change; measure every widget; a host spike before the shared fixes; "Show less" also at the top of expanded content.
