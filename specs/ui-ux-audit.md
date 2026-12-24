# UI/UX findings register

The single list of UI and UX defects in the Sigil widgets, with a severity, evidence and a status for each. It belongs to the audit plan in [`.marvin/plan/ui-ux-audit/plan.md`](../.marvin/plan/ui-ux-audit/plan.md).

`src/__tests__/ui-audit-register.test.ts` keeps this file, the widget registry and `scripts/ui-check/baseline.json` in step. It reads the tables below, so keep their columns.

## How to read and change it

- **Severity.** *Critical* blocks reading or using a widget. *Major* makes it hard, or fails WCAG 2.2 A or AA. *Minor* is polish.
- **Checks.** What `npm run test:ui` reports for the finding: the rule, then the element, with tile numbers left out. A dash means no detector sees it.
- **Status.** `open`; `fixed`, with a link to the pull request; or `declined`, with the owner's reason.
- A pull request that fixes a finding removes its baseline entries and sets the status here. A new baseline entry needs a finding here first.

Limits the check applies: 720 px high (900 px when the widget is narrower than 480 px), six tab stops outside table headers, contrast 4.5:1 (3:1 for large text), widths 320, 480 and 768 px, both themes, Chromium.

## Widgets

### bar-chart

| Id | Severity | Finding | Evidence | Checks | Status | Pull request or reason |
|---|---|---|---|---|---|---|
| BAR-1 | critical | One legend row per bar: a 120-bar chart is 7,588 px high at 320 px, of which the plot is about 360 px. Seven bars already pass the budget at 480 px. | `bar-large-vertical`, `bar-small-vertical` | `height .sigil-root` | open | |
| BAR-2 | major | Every legend row is a tab stop, 123 of them for 120 bars. | `bar-large-vertical` | `tab-stops .sigil-root` | open | |
| BAR-3 | major | Category ticks and value labels of 20 or more bars run into each other below 768 px. | `bar-medium-vertical`, `bar-large-vertical` at 320 px | `overlap .recharts-text`, `overlap .recharts-layer text` | open | |
| BAR-4 | minor | The first tilted category label starts outside the chart and loses its first letters. | `bar-edge-labels` at 320 and 480 px | `svg-cut-text .recharts-text` | open | |
| BAR-5 | major | Long names are shortened on the axis and in the legend at once, so the full name is nowhere on screen or in a title. | `bar-edge-labels` at 320 px | `shortened-text .recharts-text`, `shortened-text .sigil-leg-name` | open | |

### line-chart

| Id | Severity | Finding | Evidence | Checks | Status | Pull request or reason |
|---|---|---|---|---|---|---|
| LINE-1 | major | Every legend row is a tab stop, nine for a multi-series chart. | `line-multi-series` | `tab-stops .sigil-root` | open | |

### pie-chart

| Id | Severity | Finding | Evidence | Checks | Status | Pull request or reason |
|---|---|---|---|---|---|---|
| PIE-1 | minor | The legend takes most pie presets slightly over the height budget, and to 1,178 px with `maxSegments` raised. | `pie-max-segments-raised`, `pie-medium` | `height .sigil-root` | open | |
| PIE-2 | major | Every legend row is a tab stop, up to 16. | `pie-max-segments-raised` | `tab-stops .sigil-root` | open | |
| PIE-3 | major | The name in the centre of the ring and the legend are shortened at once, so the full name cannot be read. | `pie-edge-labels` at 320 px | `shortened-text .recharts-surface text`, `shortened-text .sigil-leg-name` | open | |

### table

| Id | Severity | Finding | Evidence | Checks | Status | Pull request or reason |
|---|---|---|---|---|---|---|
| TABLE-1 | critical | All rows are drawn at once: 200 rows are 9,138 px high at 320 px, with no limit, paging or inner scroll. | `table-large` | `height .sigil-root` | open | |
| TABLE-2 | major | The area that scrolls sideways cannot take focus, so its hidden columns are out of reach from the keyboard. | `table-edge-wide-content` at 320 px; `src/widgets/table/TableView.tsx` | `axe/scrollable-region-focusable .sigil-table-scroll` | open | |
| TABLE-3 | major | Sorting is mouse-only: the click handler sits on `<th>`, with no button, focus or key handling. | `src/widgets/table/TableView.tsx`, `onHeaderClick` | — | open | |

### scatter-chart

| Id | Severity | Finding | Evidence | Checks | Status | Pull request or reason |
|---|---|---|---|---|---|---|
| SCAT-1 | major | Every legend row is a tab stop, up to nine. | `scatter-multi-series` | `tab-stops .sigil-root` | open | |

### treemap

| Id | Severity | Finding | Evidence | Checks | Status | Pull request or reason |
|---|---|---|---|---|---|---|
| TREE-1 | major | Tile labels are white on every fill: about 2.4:1 on the blue of the dark theme and 4:1 in the light one. | `treemap-minimal` in both themes | `svg-contrast .sigil-mark text` | open | |
| TREE-2 | major | Labels longer than their tile are cut mid-word with no ellipsis, or run over the next tile. | `treemap-edge-labels`, `treemap-nested` at 320 px | `svg-cut-text .sigil-mark text`, `overlap .sigil-mark text` | open | |

### heatmap

| Id | Severity | Finding | Evidence | Checks | Status | Pull request or reason |
|---|---|---|---|---|---|---|
| HEAT-1 | major | Column headers are never thinned out: 24 or 31 of them overlap below 768 px. | `heatmap-medium`, `heatmap-large` at 320 px | `overlap .sigil-canvas text` | open | |
| HEAT-2 | major | Tilted column headers run past the top or right edge of the chart, at every width. | `heatmap-edge-labels` | `svg-cut-text .sigil-canvas text` | open | |
| HEAT-3 | minor | The preset for the diverging scale has no Storybook story, so the catalog misses it. | `heatmap-diverging`; `src/widgets/heatmap/Heatmap.stories.tsx` | — | open | |

### stat-panel

| Id | Severity | Finding | Evidence | Checks | Status | Pull request or reason |
|---|---|---|---|---|---|---|
| STAT-1 | critical | At 320 px the edge of a card cuts through its value or its status badge, so a wrong number can be read. | `stat-medium`, `stat-rich`, `stat-edge-labels` | `cut-text .sigil-stat-card span` | open | |

### sankey

| Id | Severity | Finding | Evidence | Checks | Status | Pull request or reason |
|---|---|---|---|---|---|---|
| SANK-1 | major | Node names are shortened, and the full name appears only in the tooltip of a mouse hover. | `sankey-edge-labels` at every width | `shortened-text .recharts-layer text` | open | |

### dashboard

A tile repeats the defects of its widget. The findings here are those that tiles cause or make worse by being narrower than any standalone widget.

| Id | Severity | Finding | Evidence | Checks | Status | Pull request or reason |
|---|---|---|---|---|---|---|
| DASH-1 | major | The toolbar of a chart tile does not wrap or shrink, so "Copy PNG" lies outside the tile and cannot be pressed at 320 px. | every dashboard preset at 320 and 480 px | `cut-text tile .sigil-toolbar-btn span` | open | |
| DASH-2 | critical | At 320 px stat cards in a tile cut their values and badges: "612,000" reads "612,00". | `dashboard-overview` | `cut-text tile .sigil-stat-card span` | open | |
| DASH-3 | critical | At 320 px the legend of a chart tile loses the names, or the right-hand figures, altogether. | `dashboard-overview`, `dashboard-minimal` | `cut-text tile .sigil-leg-name`, `cut-text tile .sigil-leg-pct`, `shortened-text tile .sigil-leg-name` | open | |
| DASH-4 | major | Ticks and value labels of chart tiles overlap or start outside the chart, on a 768 px dashboard too. | `dashboard-overview` | `overlap tile .recharts-text`, `overlap tile .recharts-layer text`, `svg-cut-text tile .recharts-text` | open | |
| DASH-5 | major | A bar tile with 20 bars is 1,688 px high for the same reason as BAR-1. | `dashboard-overview` | `height tile .sigil-root` | open | |
| DASH-6 | major | Muted text on the sunken surface of embedded cards and tables is 4.41:1 in the light theme. | `dashboard-minimal`; `textMuted` in `src/widgets/shared/theme.ts` | `contrast tile .sigil-stat-card span`, `contrast tile .sigil-table th` | open | |
| DASH-7 | major | A table tile that scrolls sideways cannot take focus, as in TABLE-2. | `dashboard-overview` at 320 px | `axe/scrollable-region-focusable tile .sigil-table-scroll` | open | |
| DASH-8 | major | Node names in a sankey tile are shortened with no full version, as in SANK-1. | `dashboard-flow` at 480 px | `shortened-text tile .recharts-layer text` | open | |

### map

No finding from the check at any width or theme. The manual audit has not been done.

## Shared states

| Id | State | Severity | Finding | Evidence | Status | Pull request or reason |
|---|---|---|---|---|---|---|
| STATE-1 | copy feedback | major | "Copied" replaces the button text and disables the button, and no live region announces it. No widget has a live region. | `src/widgets/shared/Toolbar.tsx` | open | |
| STATE-2 | toolbar | minor | Toolbar text is 10.5 px, the smallest text on every chart. | `.sigil-toolbar-btn` in `src/widgets/shared/styles.css` | open | |
| STATE-3 | numbers | minor | Number formatting mixes fixed `en-US` with the browser locale, so two widgets can write one number in two ways. | `src/widgets/shared/chart-text.ts` against the stat-panel, map and heatmap views and `color-scale.tsx` | open | |

Not audited yet: loading, empty, error, tooltip and drill-down menu. They are task P7.T1 of the plan.

## Widgets that are not in the registry yet

Seen in the sandbox on 2026-12-24, on the head of pull request #80. They move into sections of their own when their widgets land.

| Widget | Finding | Evidence |
|---|---|---|
| funnel | At 320 px stage values and drop-off text are cut off at the right edge. | `funnel-edge-labels` |
| timeline | The labels "Now" and "Code freeze" overlap at 320 px. | `timeline-gantt` |

## Host growth

Whether a host lets a widget grow after it has loaded. This decides how expanded content behaves: it grows, or it scrolls inside a bounded area.

| Host | Frame grows to 6,000 px | `containerDimensions` | Date |
|---|---|---|---|
| Claude Desktop | | | |
| Claude web | | | |
| VS Code | | | |

**Decision for expanded content:** not taken.

### Steps

The probe is a development-only MCP server, `scripts/host-probe/`. Run `npm ci` once, and replace `/path/to/sigil` with the absolute path of your clone.

1. **Claude Desktop.** Settings → Developer → Edit Config, add the entry below under `mcpServers`, then quit and reopen the app.

   ```json
   "sigil-host-probe": {
     "command": "/path/to/sigil/node_modules/.bin/tsx",
     "args": ["/path/to/sigil/scripts/host-probe/server.ts"]
   }
   ```

2. **VS Code.** Put the same entry, with `"type": "stdio"` added, under `servers` in the user or workspace `mcp.json`, and start the server.
3. **Claude web.** Run the two commands below in separate terminals, then add `<the https URL>/mcp` as a custom connector. The host header is needed because the server accepts local requests only.

   ```bash
   npx tsx scripts/host-probe/server.ts --http
   npx cloudflared tunnel --url http://127.0.0.1:3002 --http-host-header 127.0.0.1:3002
   ```

4. In each host, ask: "Show the host growth probe."
5. Press **Grow to 6000 px**, wait two seconds, and copy the text under the buttons. Check that "END OF PROBE" is reached by scrolling the chat itself. If a second scrollbar appears inside the widget, the host caps the frame.
6. Fill in the row above, then remove the connector and the config entries.

## Manual protocol

Each cell takes `pass`, a finding id, or `n/a` with a reason. The columns are the three hosts, VoiceOver on macOS, touch on a phone, and the drill-down menu near each edge of the frame. It is filled in task P7.T2, on the corrected widgets.

| Widget | Claude Desktop | Claude web | VS Code | VoiceOver | Touch | Menu at the edges |
|---|---|---|---|---|---|---|
| bar-chart | | | | | | |
| line-chart | | | | | | |
| pie-chart | | | | | | |
| table | | | | | | |
| scatter-chart | | | | | | |
| treemap | | | | | | |
| heatmap | | | | | | |
| stat-panel | | | | | | |
| sankey | | | | | | |
| dashboard | | | | | | |
| map | | | | | | |
