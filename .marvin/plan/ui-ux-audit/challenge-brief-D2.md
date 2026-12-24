# Challenge brief: D2

- Requirements served: FR-4 (a widget with many items opens at a bounded height, says how many items are hidden, and shows them on request); FR-7 (a small fixed number of tab stops); NFR-1 (payloads valid today stay valid and mean the same); NFR-2 (CSV exports every row).
- Constraints: the host sizes the iframe from content height (`src/widgets/shared/styles.css:25-29`); design brief targets 300-500 px tall (`specs/design-system-brief.md`); a 200-row table is 6106 px tall today and a 120-bar chart 7556 px because of its legend; the pie already folds its tail into an expandable "Other" (`src/widgets/pie-chart/collapse.ts`).
- Chosen option: automated check first, then shared fixes, then a manual audit.
- Decision: long content (table rows, legend rows) shows a first portion and a "Show all N" control in the widget; expanding grows the widget. No inner scroll area, and no new payload field.
- Alternatives considered: inner scroll with a fixed height (bounded always; nested scrolling in a chat, hidden content is easy to miss, PNG export and keyboard need extra care). Pagination (bounded; more controls, breaks scanning and find-in-page). A payload field such as `maxRows` (the model decides; public contract to keep, models will omit it). Leave as is.
