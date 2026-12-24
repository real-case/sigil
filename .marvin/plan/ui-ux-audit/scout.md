# Scout: UI/UX audit

Code read: branch `claude/project-thread-g67yvf` at 431a562 (PR #80, the top of the stack #77 -> #80). `dev` at aed1a4b has only phase 0.
Paths below are relative to `src/widgets/` on that branch unless they start at the root.

Method: every sandbox preset (118) rendered in Chromium at 320 px light, 768 px light and 768 px dark: 354 renders, each with a screenshot, a DOM measurement and an axe-core scan (WCAG 2.x A/AA tags). Not covered: real hosts, screen readers, Firefox, Safari, touch, hover and menu states. Findings are observations from that sweep, not a finished audit.

## Relevant areas

- 15 widgets are registered in `src/registry.ts`; each `*View.tsx` renders inside `mountWidget` (`shared/widget-shell.tsx`), which owns loading, error and theme states.
- Shared UI: `ChartHeader`, `Toolbar`, `ValueLegend`, `SigilTooltip`, `MarkMenu`, `EmptyState`, `LoadingSkeleton`, `Card`, `styles.css` (1168 lines), `theme.ts`.
- Audit surfaces that already exist: sandbox (`sandbox/Sandbox.tsx`), Storybook, manual QA in `TESTING.md` sections A5 and A6.

## Observed in the sweep

| # | Observation | Evidence |
|---|---|---|
| O1 | A legend row per bar makes a 120-bar chart 7556 px tall with 123 tab stops; the chart is about 300 px of that | preset `bar-large-vertical`; `bar-chart/BarChartView.tsx:483`; one button per item, `shared/ValueLegend.tsx:135` |
| O2 | A 200-row table is 6106 px tall at 768 px and 9140 px at 320 px: no row limit, paging or inner scroll | preset `table-large` |
| O3 | A dashboard reaches 3251 px at 768 px, 4897 px at 320 px, 49 tab stops | preset `dashboard-overview` |
| O4 | At 320 px the funnel cuts off stage values and drop-off text at the right edge | preset `funnel-edge-labels`; `funnel/FunnelView.tsx` |
| O5 | At 320 px stat cards in a dashboard clip their badge ("On tra") and value ("612,00") | preset `dashboard-overview`; `stat-panel/StatPanelView.tsx` |
| O6 | Treemap labels are clipped mid-word with no ellipsis | preset `treemap-edge-labels`, 320 and 768 px |
| O7 | Dense axis labels overlap: 31-column heatmap header and 120-bar axis at 320 px; value labels collide on a 20-bar tile inside a 768 px dashboard | presets `heatmap-large`, `bar-large-vertical`, `dashboard-overview` |
| O8 | Timeline labels "Now" and "Code freeze" overlap at 320 px | preset `timeline-gantt` |
| O9 | Muted text on embedded stat cards is 4.41:1 in light theme, below 4.5:1 | axe `color-contrast`, 6 of 7 dashboard presets; `textMuted` `shared/theme.ts:310` |
| O10 | The table scroll container is not keyboard-focusable at 320 px | axe `scrollable-region-focusable`; `table/TableView.tsx:355` |
| O11 | "Copied" feedback changes the button text and disables it; no live region announces it, and no `aria-live` exists in any widget | `shared/Toolbar.tsx` |
| O12 | Number formatting mixes fixed `en-US` with the browser locale | `shared/chart-text.ts:44` against `stat-panel/StatPanelView.tsx:11`, `map/MapView.tsx:17`, `heatmap/HeatmapView.tsx:27` |
| O13 | Toolbar text is 10.5 px, the smallest text on every chart | `shared/styles.css:125` |
| O14 | Table sorting is mouse-only: the handler sits on `<th onClick>` with no button, focus or key handling (found by reading, not by axe) | `table/TableView.tsx`, `onHeaderClick` |
| O15 | Preset `heatmap-diverging` has no Storybook story, so the catalog misses the diverging scale | `sandbox/datasets/heatmap.ts` against `heatmap/Heatmap.stories.tsx` |

Outside O9 and O10, axe reported no A/AA violations, and no preset raised a console or page error.

## Similar features (patterns to reuse)

- Pie already caps segments and folds the rest into an expandable "Other" (`pie-chart/collapse.ts`): the pattern for O1.
- Sankey fits, truncates or drops labels by available width (`sankey/SankeyView.tsx`): the pattern for O4, O6 and O7.
- Dashboard steps its columns down by width (`dashboard/grid-layout.ts`).
- Marks share one tab stop through `shared/roving-focus.ts`: the pattern for O1 and O3.

## Data model touched

None for the audit. Fixes may add optional payload fields in `src/shared/schemas.ts`.

## Conventions and ADRs in force

- `CLAUDE.md`: markdown in English; no unprompted bundle-size work; `a11y` lint on; charts named with `chartLabel`, never `role="img"`; PRs target `dev`.
- No ADR directory. Design records are `specs/design-system-brief.md` and `specs/design-system-tokens.json`; the brief sets the canvas at 600-800 px wide and 300-500 px tall, which O1-O3 exceed.
- Palette contrast is pinned by `src/__tests__/palette.test.ts`.

## Hazards

- PRs #77-#80 are unmerged drafts. A fix branched from `dev` would miss four new widgets (funnel, info-card, distribution, timeline) and conflict with the stack.
- The test environment is `node`; layout, focus and overflow cannot be asserted there. Lesson "An oracle you have not watched fail is not a proof" applies to any new visual check.
- `MarkMenu` clamps its x position but not y (`shared/MarkMenu.tsx`); a menu on a low mark may leave the iframe. Not tested.
- Host behaviour (iframe height, clipboard, `message`) is still "not yet checked" in `TESTING.md` section A6.
- `TESTING.md` still says 10 and 13 tools in its sign-off list; the registry has 15.

## Already decided by the code

- The iframe follows content height: `shared/styles.css:25-29` forbids `height: 100%`, so a tall widget becomes a tall chat message.
- `.sigil-legend` gets a 420 px scroll cap only when its container is wider than 760 px (`shared/styles.css:180-190`); chat width is usually below that.
- CI (`.github/workflows/ci.yml`) has no browser step; no Playwright or axe dependency beyond `@storybook/addon-a11y`, which nothing runs in CI.
- Themes: light and dark, host first, OS as fallback. Width presets: 320, 480, 768, 1024.
- Heatmap, treemap, map, funnel, distribution and timeline marks are keyboard-reachable.

## Only the user can answer

- ~~Audit only, or audit and fixes~~: answered 2026-12-24, audit and fixes.
- Which code is audited, and whether the stack merges first.
- Whether visual restyling is in scope, given that all website directions were rejected in November.
- Which hosts must be checked by hand, and by whom.
