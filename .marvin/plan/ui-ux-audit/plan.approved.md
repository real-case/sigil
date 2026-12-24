# UI/UX audit of the Sigil widgets

| Status | Version | Updated |
|---|---|---|
| approved | 1.0 | 2026-12-24 |

Progress is not tracked here. Run `/marvin:plan-status ui-ux-audit`: it derives progress from the
board and the spec corpus.

## How to execute this plan

1. Work phase by phase. Start a phase only after the previous phase meets its exit criteria.
   Phase 1 may start at once; phase 2 and all later phases also wait for its entry condition (section 7).
2. Start a task only when every task in its "Depends on" is done.
3. Each task becomes one spec and one pull request into `dev`. With marvin,
   `/marvin:plan-next ui-ux-audit` picks the next ready task and starts `/marvin:task-start` on it.
   Without marvin, implement the task, prove its acceptance criteria and merge it on its own.
4. When reality differs from the plan, change the plan before continuing. A change to a
   requirement, an acceptance criterion, a public contract or a decision needs the owner's
   approval and a new version in the Change log.

## 0. Context manifest

### 0.1 Source

> In a separate thread, run marvin start plan for a UI/UX audit of the project.

(Translated from Russian, because repository Markdown is in English.) On 2026-12-24 the
owner chose the scope "audit and fixes".

### 0.2 Scope and non-goals

- In scope: the 15 widgets as they appear in a host at 320 to 768 px, in both themes, and their
  shared states: loading, empty, error, tooltip, drill-down menu.
- Out of scope: the sigil.live website; a new visual style; new chart types; tool descriptions and
  tool selection; bundle size; browsers other than Chromium in the automated check (Safari and
  Firefox are looked at only where a host uses them); a height limit for a whole dashboard, whose
  height is the sum of its bounded tiles.

### 0.3 Abstraction level

- This plan specifies: the checks, the limits, the rules for collapsing, fitting and announcing,
  the order of work, and what proves each requirement.
- Left to each task's spec: component APIs beyond the signatures named here, exact wording,
  detector algorithms, visual details of the "Show all" control.

### 0.4 Code touched

| Path / symbol / table | Change | New? |
|---|---|---|
| `scripts/ui-check/`, `npm run test:ui` | Playwright and axe check, baseline | new |
| `src/widgets/sandbox/App.tsx`, `BarePreset.tsx`, `fake-host.ts` | bare preset route, simulated host | partly |
| `src/widgets/sandbox/datasets/*.ts` and stories | largest-payload presets | |
| `scripts/host-probe/` | development-only probe for hosts | new |
| `scripts/setup-branch-workflow.sh` | `ui-check` in the rulesets | |
| `.github/workflows/ci.yml` | `ui-check` job | |
| `specs/ui-ux-audit.md`, `specs/ui-rules.md` | register, rules | new |
| `src/widgets/shared/` | `bounded-list.ts`, `fit-text.ts`, `use-container-width.ts`, `announce.tsx` new; `ValueLegend`, `Toolbar`, `MarkMenu`, `SigilTooltip`, `color-scale.tsx`, `theme.ts`, `chart-text.ts`, `roving-focus.ts`, `styles.css` changed | partly |
| `src/widgets/*/…View.tsx` | label, height and keyboard fixes | |
| `src/__tests__/` | register, payload compatibility and palette tests | partly |
| `TESTING.md`, `CLAUDE.md` | widget list, counts, pointer to the rules | |

### 0.5 Related code (read, not changed)

| Path | Why it matters |
|---|---|
| `src/widgets/sandbox/datasets/index.ts` | `WIDGET_ENTRIES`, the source of presets |
| `src/widgets/shared/follow-up.ts` | `ask` returns `false` on refusal, error or a message in flight |
| `src/widgets/pie-chart/collapse.ts` | existing pattern for folding a tail |
| `src/widgets/sankey/SankeyView.tsx` | existing pattern for width-based labels |
| `src/widgets/shared/export-utils.ts` | PNG export serialises the SVG alone |
| `src/shared/schemas.ts` | payload contract, must not change |

### 0.6 Constraints

- Markdown is in English (`CLAUDE.md`). Pull requests target `dev` (`CLAUDE.md`).
- Clickable marks are keyboard-reachable through `roving-focus.ts`; charts are named with
  `chartLabel`, never `role="img"` (`CLAUDE.md`).
- The host sizes the frame from content, so `height: 100%` is forbidden
  (`src/widgets/shared/styles.css:25-29`).
- Unit tests run in the `node` environment and cannot measure layout (`vitest.config.ts`).
- No bundle-size work (`CLAUDE.md`). Playwright and axe are development dependencies only.

### 0.7 Decision log

| # | Decision | Alternatives rejected | Why | Challenge |
|---|---|---|---|---|
| D0 | Order: automated check, shared fixes, per-widget fixes, manual audit | Full audit first; one widget at a time | Known defects repeat in shared code, and the check gives the first half of the audit | not challenged: reversible while a draft. Proposed by the planner, approved by the owner; see A1 |
| D1 | Playwright and axe over a bare sandbox route, asserting geometry, with a baseline | Storybook runner (one preset has no story); Vitest browser mode; pixel comparison; manual only | Names the defect, covers every preset, no noise from rendering differences | holds if: JavaScript-side shortening has its own rule, SVG contrast has its own detector, a spike proves the time budget. All three are in P1.T1 |
| D2 | Long content opens as a first portion with "Show all N"; no payload field | Inner scroll; pagination; `maxRows` field | Hidden content is counted, no wheel trap in a chat, no public contract | holds if: drawn rows, panels and cards are covered (P5.T1 to P5.T6), the portion follows a height budget (P3.T1), hosts accept growth (P1.T4) |
| D3 | A defect that repeats is fixed in `src/widgets/shared/`; each widget owns its width, ticks and collisions | Fix each widget alone; replace the Recharts axes and legends | Eight copies of a truncate function already exist | holds if: the helper takes pixels (P4.T1), widget work is planned (P4.T2 to P4.T7), every consumer is re-checked (the check runs on all) |
| D4 | No change to widgets, shared UI or schemas until #77 to #80 are in `dev`; tooling starts now | Wait for everything; stack on #80; fix on `dev` and port | Tooling does not overlap the stack; fixes do | reconsider → switched from "nothing starts" to this wording; approved with the plan, 2026-12-24 |
| D5 | Height budget 720 px (900 px at 320 px wide); six tab stops | The 300-500 px of the design brief | In vertical charts plot and header take about 420 px, which leaves room for five legend rows; horizontal bars get lower plot caps in P5.T6 | not challenged: a constant, easy to change; see A3 |
| D7 | A collapsed PNG shows the visible items and an "n of N" line; every widget with a growing height is bounded, info-card and stat-panel included. Faceted line charts have no Copy PNG and gain none | Export all items; accept silent loss; exclude the card widgets | The image matches the screen and does not mislead; one rule has no exceptions to remember | not challenged: reversible; see A9 |
| D6 | Fixed `en-US` formatting | Browser locale | Interface text is English, and shared captures read the same everywhere | not challenged: reversible; see A4 |

### 0.8 Assumptions

| # | Assumption | Status | How verified / who confirmed |
|---|---|---|---|
| A1 | The order in D0 suits the owner | confirmed (by owner) | plan approval, 2026-12-24 |
| A2 | Bar: WCAG 2.2 AA, 320 to 768 px, both themes; no restyling | confirmed (by owner) | plan approval, 2026-12-24 |
| A3 | The limits in D5 suit the owner | confirmed (by owner) | plan approval, 2026-12-24 |
| A4 | `en-US` for every widget suits the owner | confirmed (by owner) | plan approval, 2026-12-24 |
| A5 | Hosts let a widget grow after load | unconfirmed | P1.T4 validates before P3.T1 |
| A9 | D7 suits the owner | confirmed (by owner) | plan approval, 2026-12-24 |
| A6 | The full matrix fits 5 minutes | unconfirmed | P1.T1 measures, P1.T2 proves. The scout sweep took 233 s for 354 states with fixed waits and screenshots. Measured again in P2.T3 with the largest presets and in P6.T3 with every pass |
| A7 | The stack merges into `dev` without conflict | verified on 2026-12-24 | `git merge-tree origin/dev <#80 head>` is clean; whether `verify` passes is unknown |
| A8 | The owner can run Claude Desktop, Claude web, VS Code, VoiceOver and a phone | confirmed (by owner) | plan approval, 2026-12-24 |

### 0.9 Open questions

| # | Question | Blocks | Default if unanswered |
|---|---|---|---|
| Q1 | When does the stack #77 to #80 land? | phases 2 to 8 | If it has not landed when phase 1 ends, the owner chooses: land part of it, combine it into one pull request, or stack the fixes with CI started by hand |

### 0.10 Lessons applied

| Lesson | How applied |
|---|---|
| An oracle you have not watched fail is not a proof | AC-1 seeds defects; P2.T3 shows each largest preset failing; P2.T4 and P8.T3 show their tests failing |
| Widget display transforms key UI state on original data indices | P3.T1 shows a prefix and resets on payload change |
| Verify documentation claims against code | AC-4 and AC-17 compare documents with the registry |
| Widget views server-render in the node test env | layout is checked in a browser, helpers in `node` |
| Closing a program requires sweeping adjacent records | P8.T2 fixes the counts in TESTING.md |
| Admin repo operations need the real-case gh account | P6.T3 |

### 0.11 Glossary

| Term | Meaning |
|---|---|
| Preset | A sample payload in the sandbox; 118 on the stack head, more after P2.T3 |
| State | One preset at one width in one theme |
| Baseline | The list of findings already known; the check fails on any difference |
| Register | `specs/ui-ux-audit.md`, the list of findings with severity and status |
| Critical / major / minor | Blocks reading or using a widget / makes it hard or fails WCAG A or AA / polish |
| Host | The application that shows the widget, such as Claude Desktop |
| Stack | Draft pull requests #77 to #80, each based on the previous one |
| Tile | A widget inside a dashboard |

## 1. Problem and goal

People read these widgets in a chat, often in a narrow column. A scout run on 2026-12-24 over 118
presets found content that does not fit there: a 120-bar chart is 7556 px tall with 123 tab stops,
a 200-row table is 6106 px tall, funnel values and stat-card values are cut at 320 px, table
sorting needs a mouse, and copy results are not announced. Nothing detects such defects today.

The work succeeded when every preset is readable and bounded from 320 px, every action works
without a mouse, the manual audit has no open critical or major finding, and CI stops these
defects from coming back.

## 2. Requirements

### 2.1 Functional

| ID | Requirement | Priority |
|---|---|---|
| FR-1 | An automated UI check renders every sandbox preset at 320, 480 and 768 px in both themes and reports cut text, overlapping labels, height and tab-stop excess, contrast failures and axe A/AA violations | must |
| FR-2 | One findings register covers all registered widgets and the shared states (loading, empty, error, tooltip, drill-down menu); each finding has a severity, evidence and a status | must |
| FR-3 | From 320 px up, a value is never cut, labels do not overlap, and a shortened label ends in an ellipsis with its full text reachable | must |
| FR-4 | A widget with many items opens within the height budget, says how many items are hidden, and shows them on request | must |
| FR-5 | Every action works from the keyboard, and the result of every action is announced to assistive technology | must |
| FR-6 | Text meets WCAG 2.2 AA contrast on every surface it sits on, including dashboard tiles and SVG labels | must |
| FR-7 | A standalone widget takes at most six tab stops, not counting table column headers, however many items it has | should |
| FR-8 | Numbers and dates follow one locale rule in every widget | should |
| FR-9 | The widgets are audited by hand in real hosts, with a screen reader and with touch, and the results enter the register | must |
| FR-10 | Every critical and major finding is fixed, or declined by the owner with a reason | must |
| FR-11 | The UI rules the fixes follow are written down, and TESTING.md matches the registered widgets | should |

### 2.2 Non-functional

| ID | Requirement | Measure |
|---|---|---|
| NFR-1 | Every payload valid before this work stays valid and keeps its meaning (must) | AC-18 |
| NFR-2 | Collapsing never removes data from Copy CSV, and a PNG of a collapsed chart says how many of its items it shows (must) | AC-8, AC-20 |
| NFR-3 | The CI check takes at most 5 minutes (should) | AC-3 |
| NFR-4 | Palette, typography and overall look stay as they are except where a contrast or legibility finding requires a change (must) | AC-19 |

## 3. Acceptance criteria

### AC-1 — Detectors catch seeded defects (covers FR-1)

- **Given** a fixture page with one seeded defect per detector (cut HTML text, SVG text wider than its mark, two overlapping labels, height over budget, seven tab stops, low-contrast HTML text, low-contrast SVG `fill`, a label shortened in JavaScript)
- **When** the check runs on the fixture page
- **Then** each seeded defect is reported under its own rule, and the clean copy of the fixture reports nothing
- **Verified by:** automated test: `npm run test:ui -- --fixtures`

### AC-2 — Full matrix with a stable baseline (covers FR-1)

- **Given** every preset in `WIDGET_ENTRIES`, three widths, two themes
- **When** the check runs twice on unchanged code
- **Then** both runs give the same findings; a finding missing from the baseline, or occurring more often than the baseline says, fails the run; an entry that no longer occurs also fails the run; the number of rendered states equals presets × 6
- **Verified by:** automated test: `npm run test:ui`

### AC-3 — CI time budget (covers NFR-3)

- **Given** the `ui-check` CI job
- **When** it runs on a pull request into `dev`
- **Then** the whole job, browser install included, finishes within 5 minutes in three consecutive runs
- **Verified by:** metric: job duration in GitHub Actions

### AC-4 — Complete register (covers FR-2)

- **Given** `specs/ui-ux-audit.md`
- **When** it is compared with `src/registry.ts` and the baseline
- **Then** every registered widget has a section, the shared states have a section, every baseline entry maps to a finding, and every finding has a severity, evidence and a status
- **Verified by:** automated test: `src/__tests__/ui-audit-register.test.ts`

### AC-5 — Nothing cut, nothing overlapping (covers FR-3)

- **Given** the full matrix
- **When** the check runs
- **Then** there are no findings under the cut-text and overlap rules
- **Verified by:** automated test: `npm run test:ui`

### AC-6 — Shortened labels stay readable (covers FR-3)

- **Given** a preset with labels too long for 320 px in each widget that draws labels
- **When** the label's mark or legend row is hovered, focused or tapped
- **Then** the full label text is shown in the tooltip or legend and is part of the mark's accessible name
- **Verified by:** automated test: `npm run test:ui` (interaction cases)

### AC-7 — Opening height within budget (covers FR-4)

- **Given** every non-dashboard preset, and every tile of a dashboard preset
- **When** it renders in its initial state
- **Then** its height is at most 720 px where the widget or tile itself is at least 480 px wide, and at most 900 px where it is narrower; the largest-payload presets are included
- **Verified by:** automated test: `npm run test:ui`

### AC-8 — Show all and show less (covers FR-4, NFR-2)

- **Given** a widget whose items exceed the budget, with the simulated host accepting messages so that table rows are focusable
- **When** the user activates "Show all N", then "Show less"
- **Then** all N items appear, then the first portion again; the button states the total; arrow keys, Home and End never leave focus on an item that is not rendered; Copy CSV holds the same rows in both states
- **Verified by:** automated test: unit test of the helper and `npm run test:ui` (interaction cases)

### AC-9 — Table works from the keyboard (covers FR-5)

- **Given** a sortable table wider than its container at 320 px
- **When** the user presses Tab, Enter or Space on a column header, and the arrow keys on the scroll area
- **Then** the column sorts, `aria-sort` follows, and the area scrolls
- **Verified by:** automated test: `npm run test:ui` (interaction cases)

### AC-10 — Action results are announced (covers FR-5)

- **Given** a widget with copy buttons, a table filter, a collapsed list and a drill-down menu, with a simulated host that accepts, refuses or is busy
- **When** the user copies, filters, sorts, expands or picks a follow-up
- **Then** a live region holds the result: copied or failed, the number of matching rows, the sort column and direction, the number of items shown, question sent or not sent; a refused follow-up is also visible as text; focus stays on the control used, or returns to the mark after the menu
- **Verified by:** automated test: `npm run test:ui` (interaction cases)

### AC-11 — Contrast on every surface (covers FR-6)

- **Given** the full matrix
- **When** the check runs
- **Then** no text is below 4.5:1 (3:1 for large text), SVG `fill` labels included
- **Verified by:** automated test: `npm run test:ui` and `src/__tests__/palette.test.ts`

### AC-12 — Few tab stops (covers FR-7)

- **Given** every non-dashboard preset, collapsed and expanded
- **When** the tab stops are counted with the simulated host accepting messages
- **Then** there are at most six, not counting table column headers
- **Verified by:** automated test: `npm run test:ui`

### AC-13 — One locale rule (covers FR-8)

- **Given** a browser set to `de-DE`
- **When** every preset renders
- **Then** numbers and dates read the same as in `en-US`
- **Verified by:** automated test: `npm run test:ui` (one extra locale run on one width)

### AC-14 — Host growth behaviour is known (covers FR-4, FR-9)

- **Given** the development-only probe widget open in Claude Desktop, Claude web and VS Code
- **When** the owner presses its button and it grows from 400 to 6000 px
- **Then** the register records for each host whether the frame grows, the `containerDimensions` the probe prints, and the resulting choice for expanded content
- **Verified by:** manual check: owner

### AC-15 — Manual audit recorded (covers FR-9)

- **Given** the manual protocol: 15 widgets in three hosts, VoiceOver on macOS, touch on a phone, drill-down menu near each frame edge
- **When** the owner and an agent work through it
- **Then** each cell of the protocol reads pass, a finding id, or not applicable with a reason
- **Verified by:** manual check: owner, completeness by `ui-audit-register.test.ts`

### AC-16 — No open critical or major finding (covers FR-10)

- **Given** the register at the end of phase 8
- **When** its statuses are read
- **Then** every critical or major finding is fixed with a pull request link or declined with the owner's reason
- **Verified by:** automated test: `ui-audit-register.test.ts`

### AC-17 — Rules and checklist are current (covers FR-11)

- **Given** `specs/ui-rules.md` and `TESTING.md`
- **When** they are compared with the code
- **Then** the rules cover height, label fitting, tab stops, announcements, contrast and locale; every widget in the registry appears in TESTING.md and no fixed widget or tool count contradicts it
- **Verified by:** automated test for the widget list, review for the rules

### AC-18 — Payloads keep working (covers NFR-1)

- **Given** the payloads of all sandbox presets as saved by P2.T4
- **When** they pass through the current guards and tools
- **Then** all are accepted, and the parsed result equals the saved one
- **Verified by:** automated test: `src/__tests__/payload-compat.test.ts`

### AC-19 — Look unchanged (covers NFR-4)

- **Given** before and after captures of one default preset per widget in both themes
- **When** the owner compares them
- **Then** the owner accepts each difference as required by a finding; the series palette values are unchanged
- **Verified by:** manual check: owner, and `src/__tests__/palette.test.ts`

### AC-20 — PNG says what it leaves out (covers NFR-2)

- **Given** a collapsed funnel, heatmap, timeline or distribution (a faceted line chart has no Copy PNG and gains none)
- **When** the user copies the PNG
- **Then** the image carries a line such as "12 of 60 lanes"; after expanding, the image holds every item and no such line
- **Verified by:** automated test: `npm run test:ui` (interaction cases, on the exported SVG)

### AC-21 — The check sees the largest payloads (covers FR-1, FR-4)

- **Given** for each widget whose height follows its data, a preset at the schema maximum, or large enough to pass the budget where the schema has none
- **When** the check runs before the bounding fixes
- **Then** each such preset is reported as a height finding, or the register shows from its layout constants that its largest form fits the budget
- **Verified by:** automated test: `npm run test:ui`, with the baseline diff in the pull request

### AC-22 — The gate blocks regressions (covers FR-1)

- **Given** the ruleset of `dev`
- **When** a pull request into `dev` has a failing `ui-check`
- **Then** it cannot be merged
- **Verified by:** manual check: `gh api` lists the check for `dev`, and one deliberately failing draft pull request into `dev` is blocked

## 4. Design

### 4.1 Chosen approach

Build a browser check first, let it produce the baseline, fix shared defects, then per-widget ones,
then audit by hand what a machine cannot judge. Options considered: a full audit first (known
defects wait), one widget at a time (shared rules decided repeatedly). This one won because it
fixes known defects early and keeps them fixed.

### 4.2 Components and responsibilities

- **Bare route**: renders one preset and nothing else, at the real viewport width.
- **UI check**: visits every state, runs the detectors, compares with the baseline.
- **Detectors**: cut text, overlap, shortened text, height, tab stops, contrast (HTML through axe,
  SVG `fill` through its own rule, because axe reads CSS `color` only), axe A/AA rules.
- **Simulated host**: lets the check exercise drill-down with a host that accepts, refuses or is busy.
- **Bounded list**: decides how many items fit the budget and owns the toggle.
- **Label fitting**: shortens text to a width in pixels. Widgets own width, tick density and
  collisions.
- **Announcer**: one live region per widget.
- **Register**: the single list of findings, checked by a unit test.

### 4.3 Data model

No payload or schema change. A baseline entry is
`{widget, preset, width, theme, host, rule, element, count}`, where `element` is a label, never a coordinate.
A register finding is a table row: id, widget, severity, evidence, status, pull request or reason.

### 4.4 Interfaces and contracts

- `npm run test:ui [-- --fixtures | --widget <name> | --update-baseline]`
- Sandbox URL: `?widget=<key>&dataset=<id>&theme=light|dark&host=none|accept|refuse|busy`; without parameters the sandbox is
  unchanged. `host` arrives in P2.T2, because `dev` has no drill-down before the stack.
- `boundedCount({count, rowHeight, budget}) → {visible, hidden}` and
  `fitText(text, availablePx, style) → string`; both pure.
- `ValueLegend` gains an opt-in property for collapsing.

### 4.5 Main flows

1. A pull request opens; `ui-check` builds the sandbox, visits every state and fails on a finding
   that is not in the baseline or on an entry that no longer occurs.
2. A fix removes its entries from the baseline in the same pull request and sets the register
   status to fixed with the link.
3. A user opens a chart with 120 bars: the plot, the first legend rows and "Show all 120". They
   expand it, and the widget grows, or scrolls where P1.T4 found that a host caps the frame.

## 5. Failure modes and edge cases

| Scenario | Expected behaviour | Handled in |
|---|---|---|
| Host refuses a follow-up, or one is in flight | the menu closes, "not sent" is shown and announced | P3.T4 |
| The last funnel stage would be hidden | it stays visible, the middle ones collapse | P5.T1 |
| A render never settles | the state fails with "not ready" after a timeout, never passes silently | P1.T1 |
| Check is flaky in CI | the job is not required until ten clean runs | P1.T2, P6.T3 |
| Baseline regenerated to hide a regression | the pull request shows added entries; adding one needs a register finding | P1.T3 |
| Payload changes while a list is expanded | the list returns to its first portion | P3.T1 |
| End key pressed in a collapsed list | focus goes to the last rendered item | P3.T1, P3.T2 |
| Filter leaves fewer rows than the portion | no toggle is shown | P3.T2 |
| A muted series sits in the hidden part of the legend | its state is kept and visible after expanding | P3.T1 |
| Host caps the frame height | expanded content scrolls inside a bounded, focusable area | P1.T4, P3.T1, P3.T2 |
| Clipboard refused by the host | the failure is announced as well as the success | P3.T4 |
| Label in Cyrillic or capitals | fitted by measured width | P4.T1 |

## 6. Phases

### P1 — Check and baseline

- **Goal:** The UI check runs over every preset in `dev`, its findings are in one register, and host growth is known. Touches tooling, documents and new development-only files, so it starts from `dev` at once.
- **Delivers:** FR-1, FR-2, FR-4, FR-9, NFR-3
- **Exit criteria:** AC-1, AC-2, AC-3, AC-4, AC-14 pass; `npm run typecheck`, `npm run lint`, `npm run build` and `npm test` are green
- **Rollback:** Revert the pull requests. Nothing shipped changes; the CI job is not required.

#### P1.T1 — Bare preset route and proven detectors

- **Depends on:** —
- **Delivers / serves:** AC-1 / FR-1
- **Files (expected):** `src/widgets/sandbox/App.tsx`, `src/widgets/sandbox/BarePreset.tsx` (new), `scripts/ui-check/` (new), `package.json`
- **Done when:** `?widget=&dataset=&theme=` renders only the view at the real viewport width, with a `data-ready` flag set after fonts and two stable layout frames; six dense presets run at all widths and themes; every seeded defect is caught; time per state is recorded in the pull request. If the projected full run exceeds 5 minutes, axe runs at one width per theme and geometry at all three.
- **Verify:** `npm run test:ui -- --fixtures`

#### P1.T2 — Full matrix, baseline and CI job

- **Depends on:** P1.T1
- **Delivers / serves:** AC-2, AC-3 / FR-1, NFR-3
- **Files (expected):** `scripts/ui-check/`, `scripts/ui-check/baseline.json` (new), `.github/workflows/ci.yml`
- **Done when:** Baseline entries hold widget, preset, width, theme, host mode (always `none` in this phase), rule, element label and a count, with no pixel values; new, more frequent and stale entries fail; the job `ui-check` is separate from `verify` and not required.
- **Verify:** `npm run test:ui` twice, then the job on the pull request

#### P1.T3 — Findings register

- **Depends on:** P1.T2
- **Delivers / serves:** AC-4 / FR-2
- **Files (expected):** `specs/ui-ux-audit.md` (new), `src/__tests__/ui-audit-register.test.ts` (new)
- **Done when:** The register holds the scout observations of section 11 and every baseline finding for the widgets in `dev`; a shared-states section exists; the manual protocol table is present and empty. The test compares with the registry and carries a pending list with funnel, info-card, distribution and timeline, so the stack can land without a red `verify`.
- **Verify:** `npm test`

#### P1.T4 — Host growth probe

- **Depends on:** P1.T3
- **Delivers / serves:** AC-14 / FR-4, FR-9
- **Files (expected):** `scripts/host-probe/` (new, development only, not in the published `files`), `specs/ui-ux-audit.md`
- **Done when:** A small local MCP server offers one probe widget with a button that grows it from 400 to 6000 px and a readout of `getHostContext().containerDimensions`, over stdio for Claude Desktop and VS Code and over HTTP behind a tunnel for Claude web, as `TESTING.md` path B does; the owner runs it in the three hosts following steps in the register; the result per host and the decision for expanded content are recorded: grow, or a bounded scroll area where a host caps the frame.
- **Verify:** manual, steps in the register

### P2 — Safety net on the merged stack

- **Goal:** On the full widget set, the check is green against a fresh baseline, covers the largest payloads, and payload compatibility is pinned. Entry condition: the stack #77 to #80 is in `dev` (see section 7).
- **Delivers:** FR-1, FR-2, FR-4, FR-5, NFR-1
- **Exit criteria:** AC-18, AC-21 pass; `npm run typecheck`, `npm run lint`, `npm run build` and `npm test` are green
- **Rollback:** Revert the pull requests; only tests, sandbox data and documents change.

#### P2.T1 — Baseline and register for all 15 widgets

- **Depends on:** P1.T3
- **Delivers / serves:** — / FR-1, FR-2
- **Files (expected):** `scripts/ui-check/baseline.json`, `specs/ui-ux-audit.md`
- **Done when:** The first pull request after the stack lands: the baseline is regenerated, each added entry has a register finding, the four new widgets have sections and the pending list of the register test is empty, and "before" captures of one default preset per widget in both themes are attached to the pull request.
- **Verify:** `npm run test:ui`, `npm test`

#### P2.T2 — Simulated host in the check

- **Depends on:** P2.T1
- **Delivers / serves:** — / FR-1, FR-5
- **Files (expected):** `src/widgets/sandbox/fake-host.ts` (moved out of `Sandbox.tsx`, where the stack adds it), `src/widgets/sandbox/BarePreset.tsx`, `scripts/ui-check/`, `specs/ui-ux-audit.md`
- **Done when:** The bare route takes `host=none|accept|refuse|busy`; the main matrix runs with `none`; tab stops are also counted with `accept` at one width; interaction cases choose their own mode; a seeded extra tab stop that exists only with a host is caught.
- **Verify:** `npm run test:ui -- --fixtures`

#### P2.T3 — Largest-payload presets

- **Depends on:** P2.T2
- **Delivers / serves:** AC-21 / FR-1, FR-4
- **Files (expected):** `src/widgets/sandbox/datasets/*.ts`, the matching `*.stories.tsx`, `scripts/ui-check/baseline.json`, `specs/ui-ux-audit.md`
- **Done when:** Presets: 20-stage funnel, 60-lane timeline, 200-row matrix heatmap, 60 cohorts, calendar heatmap with days in ten years, 12-group histogram, 20-item info-card, 60-item stat-panel, 12 line facets, horizontal bars with 60 categories (multi-series), 20 bars (single series) and 20 steps (waterfall), pie with 60 slices and `maxSegments` 50. Each appears in the baseline as a height finding. The 12-group box plot opens at about 650 px by its constants, so it gets a preset and a register note instead. The CI time is measured again; above 5 minutes, axe moves to one width per theme, then the largest presets to one theme.
- **Verify:** `npm run test:ui`

#### P2.T4 — Payload compatibility pin

- **Depends on:** P2.T2, P2.T3
- **Delivers / serves:** AC-18 / NFR-1
- **Files (expected):** `src/__tests__/payload-compat.test.ts`, `src/__tests__/fixtures/payloads/` (new)
- **Done when:** All preset payloads are saved as fixtures and pinned through guards and tools; the test is shown to fail when a field is made stricter.
- **Verify:** `npm test`

### P3 — Shared fixes

- **Goal:** The defects that repeat across widgets are gone: legends and tables open bounded, results are announced, the table works from the keyboard, contrast holds on every surface, numbers read the same everywhere.
- **Delivers:** FR-4, FR-5, FR-6, FR-7, FR-8, NFR-2
- **Exit criteria:** AC-8, AC-9, AC-10, AC-11, AC-13 pass; `npm run typecheck`, `npm run lint`, `npm run build` and `npm test` are green
- **Rollback:** Each task is one pull request and reverts alone; the helper's consumers revert before the helper.

#### P3.T1 — Bounded legend with one tab stop

- **Depends on:** P1.T4, P2.T4
- **Delivers / serves:** — / FR-4, FR-7, NFR-2
- **Files (expected):** `src/widgets/shared/bounded-list.ts` (new), `src/widgets/shared/ValueLegend.tsx`, `src/widgets/shared/roving-focus.ts`, `src/widgets/shared/styles.css`, bar, line, pie and scatter views
- **Done when:** One helper takes item count, row height and height budget and returns visible count, hidden count and a toggle, reset when the payload changes; collapse is opt-in on `ValueLegend`; the legend shows a prefix of its rows, so colours and mute state keep their index; it is one tab stop with arrow keys; "Show less" is also at the top of expanded content; the 420 px legend scroll cap is removed. In pie, "Other" and "Show top N" decide which slices are drawn, and "Show all N" decides only how many legend rows are listed; the legend is bounded in every case, both controls may appear, and the "Other" row is always listed.
- **Verify:** `npm run test:ui`, `npm test`

#### P3.T2 — Bounded table rows

- **Depends on:** P3.T1
- **Delivers / serves:** AC-8 / FR-4, NFR-2
- **Files (expected):** `src/widgets/table/TableView.tsx`
- **Done when:** Rows are cut after sorting and filtering, at render only; the hidden count follows the filter; roving focus counts rendered rows; Copy CSV exports all filtered rows in both states, as it does today; the expanded state follows the P1.T4 decision.
- **Verify:** `npm run test:ui`

#### P3.T3 — Keyboard sorting and scrolling in the table

- **Depends on:** P2.T4
- **Delivers / serves:** AC-9 / FR-5
- **Files (expected):** `src/widgets/table/TableView.tsx`
- **Done when:** Column headers hold real buttons; the scroll area is focusable and named only when it overflows.
- **Verify:** `npm run test:ui`

#### P3.T4 — Announced results

- **Depends on:** P3.T2, P3.T3
- **Delivers / serves:** AC-10 / FR-5
- **Files (expected):** `src/widgets/shared/announce.tsx` (new), `src/widgets/shared/Toolbar.tsx`, `src/widgets/shared/MarkMenu.tsx`, `src/widgets/table/TableView.tsx`, `src/widgets/shared/bounded-list.ts`
- **Done when:** One polite live region per widget carries every result named in AC-10; copy buttons are no longer disabled while showing a result and ignore repeat presses; the menu uses the result of `ask`, which it discards today, and a refusal is also shown as text.
- **Verify:** `npm run test:ui`

#### P3.T5 — Contrast on sunken surfaces and SVG labels

- **Depends on:** P2.T4
- **Delivers / serves:** AC-11 / FR-6
- **Files (expected):** `src/widgets/shared/theme.ts`, `src/widgets/stat-panel/StatPanelView.tsx`, `src/__tests__/palette.test.ts`
- **Done when:** Muted text clears 4.5:1 on the sunken surface in both themes (4.41:1 today in light); the palette test pins text against every surface token; SVG label findings are cleared.
- **Verify:** `npm test`, `npm run test:ui`

#### P3.T6 — One locale rule

- **Depends on:** P2.T4
- **Delivers / serves:** AC-13 / FR-8
- **Files (expected):** `src/widgets/shared/chart-text.ts`, `src/widgets/shared/color-scale.tsx`, stat-panel, map and heatmap views
- **Done when:** All formatters come from one shared module with a fixed `en-US` locale.
- **Verify:** `npm run test:ui`

### P4 — Readable labels per widget

- **Goal:** Every value and label can be read from 320 px up.
- **Delivers:** FR-3
- **Exit criteria:** AC-5, AC-6 pass; `npm run typecheck`, `npm run lint`, `npm run build` and `npm test` are green
- **Rollback:** Each task is one pull request and reverts alone.

#### P4.T1 — Pixel-based label fitting on bar and treemap

- **Depends on:** P2.T4
- **Delivers / serves:** — / FR-3
- **Files (expected):** `src/widgets/shared/fit-text.ts` (new), `src/widgets/shared/use-container-width.ts` (new), `src/widgets/bar-chart/BarChartView.tsx`, `src/widgets/treemap/TreemapView.tsx`
- **Done when:** `fitText(text, availablePx, style)` measures text instead of counting characters and handles Cyrillic; it works for both widgets without a widget-specific flag. If it does not, only measuring and ellipsis are shared and the plan is revised.
- **Verify:** `npm run test:ui`, `npm test`

#### P4.T2 — Axis and value labels in Recharts widgets

- **Depends on:** P4.T1
- **Delivers / serves:** — / FR-3
- **Files (expected):** line, scatter, grouped bar and waterfall views
- **Done when:** Tick density, rotation and value labels follow the measured width; value labels that would collide are dropped and stay in the tooltip.
- **Verify:** `npm run test:ui`

#### P4.T3 — Funnel at narrow widths

- **Depends on:** P4.T1
- **Delivers / serves:** — / FR-3
- **Files (expected):** `src/widgets/funnel/FunnelView.tsx`
- **Done when:** Stage values and drop-off lines are whole at 320 px in both orientations.
- **Verify:** `npm run test:ui`

#### P4.T4 — Heatmap column headers

- **Depends on:** P4.T1
- **Delivers / serves:** — / FR-3
- **Files (expected):** `src/widgets/heatmap/HeatmapView.tsx`
- **Done when:** Column headers thin out instead of overlapping; the hidden ones stay in the tooltip.
- **Verify:** `npm run test:ui`

#### P4.T5 — Timeline marker labels

- **Depends on:** P4.T1
- **Delivers / serves:** — / FR-3
- **Files (expected):** `src/widgets/timeline/TimelineView.tsx`
- **Done when:** Marker labels such as "Now" and "Code freeze" take separate rows or shorten.
- **Verify:** `npm run test:ui`

#### P4.T6 — Stat cards in narrow tiles

- **Depends on:** P4.T1
- **Delivers / serves:** — / FR-3
- **Files (expected):** `src/widgets/stat-panel/StatPanelView.tsx`, `src/widgets/shared/styles.css`
- **Done when:** Values and badges are whole at 320 px, standalone and in a dashboard tile; cards drop to one column when a value would not fit.
- **Verify:** `npm run test:ui`

#### P4.T7 — Full text of shortened labels

- **Depends on:** P3.T1, P4.T2, P4.T3, P4.T4, P4.T5, P4.T6
- **Delivers / serves:** AC-5, AC-6 / FR-3
- **Files (expected):** `src/widgets/shared/ValueLegend.tsx`, `src/widgets/shared/SigilTooltip.tsx`, sankey, distribution and map views
- **Done when:** Every shortened label can be read by hover, keyboard and tap, and marks carry the full name; no cut-text or overlap entry is left in the baseline.
- **Verify:** `npm run test:ui`

### P5 — Bounded height

- **Goal:** Every widget opens within the budget at its largest payload.
- **Delivers:** FR-3, FR-4, NFR-2
- **Exit criteria:** AC-7, AC-20 pass; `npm run typecheck`, `npm run lint`, `npm run build` and `npm test` are green
- **Rollback:** Each task is one pull request and reverts alone.

#### P5.T1 — Bounded funnel stages

- **Depends on:** P3.T2, P4.T7
- **Delivers / serves:** — / FR-4, NFR-2
- **Files (expected):** `src/widgets/funnel/FunnelView.tsx`
- **Done when:** The first stages and the last one stay visible, the middle ones collapse; conversion figures are computed from all stages; the SVG carries the "n of N" line while collapsed.
- **Verify:** `npm run test:ui`

#### P5.T2 — Bounded heatmap rows

- **Depends on:** P5.T1
- **Delivers / serves:** — / FR-4, NFR-2
- **Files (expected):** `src/widgets/heatmap/HeatmapView.tsx`, `src/widgets/heatmap/CalendarView.tsx`
- **Done when:** Matrix rows, cohorts and calendar years use the helper, the calendar showing its latest years in their usual order; colour scale and cohort averages are computed from all rows; the "n of N" line is in the SVG.
- **Verify:** `npm run test:ui`

#### P5.T3 — Bounded timeline lanes

- **Depends on:** P5.T1
- **Delivers / serves:** — / FR-4, NFR-2
- **Files (expected):** `src/widgets/timeline/TimelineView.tsx`
- **Done when:** Lanes use the helper; the time axis, global markers and "now" keep the range of all lanes; the "n of N" line is in the SVG.
- **Verify:** `npm run test:ui`

#### P5.T4 — Bounded panels

- **Depends on:** P5.T2, P5.T3
- **Delivers / serves:** AC-20 / FR-4, NFR-2
- **Files (expected):** `src/widgets/distribution/DistributionView.tsx`, `src/widgets/line-chart/LineChartView.tsx`
- **Done when:** Distribution groups and line facets use the helper by panel; shared axes keep the domain of all panels; the facets of one chart share one tab stop; distribution carries the "n of N" line in its SVG. As the last task that collapses an SVG, it completes the exported-image cases that P5.T1 to P5.T3 each add for their widget.
- **Verify:** `npm run test:ui`

#### P5.T5 — Bounded cards

- **Depends on:** P4.T6, P3.T2
- **Delivers / serves:** — / FR-4
- **Files (expected):** `src/widgets/info-card/InfoCardView.tsx`, `src/widgets/stat-panel/StatPanelView.tsx`
- **Done when:** Info-card items, its ranking included, and stat cards use the helper.
- **Verify:** `npm run test:ui`

#### P5.T6 — Horizontal bar height

- **Depends on:** P5.T4, P5.T5
- **Delivers / serves:** AC-7 / FR-3, FR-4
- **Files (expected):** `src/widgets/bar-chart/BarChartView.tsx`, `src/widgets/bar-chart/SeriesBarView.tsx`, `src/widgets/bar-chart/WaterfallView.tsx`, `scripts/ui-check/baseline.json`
- **Done when:** The plot height caps of horizontal bars (560 px single series, 640 px multi-series, 600 px waterfall today) follow one rule, so that header, plot, three legend rows and the toggle fit the budget; every bar is still drawn, at least 4 px thick, and when that does not fit the plot may take the whole budget and the legend starts with its toggle only; category labels thin out by row height and the hidden ones stay in the tooltip; as the last bounding task it leaves no height entry in the baseline.
- **Verify:** `npm run test:ui`

### P6 — Required gate

- **Goal:** The baseline is empty and the check blocks regressions.
- **Delivers:** FR-1, FR-5, FR-7
- **Exit criteria:** AC-12, AC-22 pass; `npm run typecheck`, `npm run lint`, `npm run build` and `npm test` are green
- **Rollback:** The gate returns to non-required first; then each pull request reverts alone.

#### P6.T1 — Tab-stop limit

- **Depends on:** P5.T6, P3.T4
- **Delivers / serves:** AC-12 / FR-7
- **Files (expected):** views still over the limit, `scripts/ui-check/baseline.json`
- **Done when:** No tab-stop entry is left in the baseline, collapsed or expanded.
- **Verify:** `npm run test:ui`

#### P6.T2 — Remaining axe findings and empty baseline

- **Depends on:** P6.T1, P3.T6, P3.T5
- **Delivers / serves:** — / FR-1, FR-5
- **Files (expected):** `scripts/ui-check/baseline.json`, views named by the remaining entries
- **Done when:** Every remaining entry is fixed; the baseline file is an empty list.
- **Verify:** `npm run test:ui`

#### P6.T3 — Required gate

- **Depends on:** P6.T2
- **Delivers / serves:** AC-22 / FR-1
- **Files (expected):** `scripts/setup-branch-workflow.sh`
- **Done when:** The script creates a ruleset for `dev` that requires `verify` and `ui-check`, and updates the existing `main` ruleset, which it skips today. After ten clean runs the owner runs it with the `real-case` account, which has admin rights: for `dev` now, and for `main` after a release has brought the `ui-check` job there, which does not hold up this phase. The final CI time, with the host, locale and interaction passes, is within the 5 minutes of AC-3 before the check becomes required.
- **Verify:** `gh api repos/real-case/sigil/rulesets`, and the blocked draft pull request

### P7 — Manual audit

- **Goal:** What a machine cannot judge is audited on the corrected widgets, and every result is in the register.
- **Delivers:** FR-2, FR-9
- **Exit criteria:** AC-15 pass; `npm run typecheck`, `npm run lint`, `npm run build` and `npm test` are green
- **Rollback:** Documentation only; revert the pull requests.

#### P7.T1 — Audit shared states, menu and touch

- **Depends on:** P6.T3
- **Delivers / serves:** — / FR-2, FR-9
- **Files (expected):** `specs/ui-ux-audit.md`
- **Done when:** Loading, empty, error, tooltip and drill-down menu are audited in the sandbox at 320 and 768 px, with mouse, keyboard and emulated touch, including a menu opened on the lowest mark (its vertical position is not clamped today); hierarchy and wording are reviewed per widget; findings have severities.
- **Verify:** review of the register

#### P7.T2 — Audit in real hosts with a screen reader

- **Depends on:** P6.T3
- **Delivers / serves:** AC-15 / FR-9
- **Files (expected):** `specs/ui-ux-audit.md`
- **Done when:** The owner runs the protocol in Claude Desktop, Claude web and VS Code, with VoiceOver and on a phone; every cell is filled.
- **Verify:** `npm test` checks completeness

### P8 — Close-out

- **Goal:** No critical or major finding is open, and the rules are written down for the next widget.
- **Delivers:** FR-10, FR-11, NFR-4
- **Exit criteria:** AC-16, AC-17, AC-19 pass; `npm run typecheck`, `npm run lint`, `npm run build` and `npm test` are green
- **Rollback:** Revert the last pull request; the fixes of earlier phases stay.

#### P8.T1 — Triage and plan the remaining fixes

- **Depends on:** P7.T1, P7.T2
- **Delivers / serves:** — / FR-10
- **Files (expected):** `specs/ui-ux-audit.md`, `.marvin/plan/ui-ux-audit/`
- **Done when:** The owner accepts or declines each open critical and major finding; each accepted one becomes its own task in this phase through a plan revision approved by the owner, and P8.T3 then depends on it.
- **Verify:** the plan tool's `validate`

#### P8.T2 — UI rules and manual checklist

- **Depends on:** P6.T3
- **Delivers / serves:** AC-17 / FR-11
- **Files (expected):** `specs/ui-rules.md` (new), `TESTING.md`, `CLAUDE.md`, `src/__tests__/registry.test.ts`
- **Done when:** A person adding a widget can follow the rules without reading this plan; `CLAUDE.md` points to the rules and to `npm run test:ui`; counts in TESTING.md no longer disagree with the registry.
- **Verify:** `npm test`

#### P8.T3 — Closing gate

- **Depends on:** P8.T1, P8.T2
- **Delivers / serves:** AC-16, AC-19 / FR-10, NFR-4
- **Files (expected):** `src/__tests__/ui-audit-register.test.ts`, `specs/ui-ux-audit.md`
- **Done when:** The register test fails on any open critical or major finding, and was shown to fail; the owner has compared the captures of P2.T1 with new ones.
- **Verify:** `npm test`

## 7. Rollout and rollback

- **Entry condition for phase 2, owner's action:** pull requests #77 to #80 are in `dev`. Their
  bases are each other's branches, and #77 targets the already merged branch of #76, so merging
  them as they are does not reach `dev`. Run the `verify` workflow by hand on the head of #80; then
  from the bottom up retarget each to `dev`, confirm `verify` ran on it, and merge with a merge
  commit. The condition holds when
  `git merge-base --is-ancestor <head of #80> origin/dev` succeeds. Then P2.T1 is the first
  pull request, because the baseline of phase 1 describes the older widget set. Dependabot #75 also
  changes dependencies; whichever of it and P1.T1 merges second resolves the lockfile.
- **Owner's action after the next release:** run `scripts/setup-branch-workflow.sh` again so that `main` also
  requires `ui-check`. Until the job exists on `main`, requiring it there would block hotfixes.
- Each task ships in the next regular release. There is no flag: collapsing is view state with no
  payload field. Releases are cut by the owner.
- Every pull request reverts alone. Phases 1, 2 and 7 change nothing that ships.

## 8. Traceability and test plan

| FR | AC | Test | Task | Phase |
|---|---|---|---|---|
| FR-1 | AC-1 | automated test: `npm run test:ui -- --fixtures` | P1.T1 | P1 |
| FR-1 | AC-2 | automated test: `npm run test:ui` | P1.T2 | P1 |
| FR-1 | AC-21 | automated test: `npm run test:ui`, with the baseline diff in the pull request | P2.T3 | P2 |
| FR-1 | AC-22 | manual check: `gh api` lists the check for `dev`, and one deliberately failing draft pull request into `dev` is blocked | P6.T3 | P6 |
| FR-2 | AC-4 | automated test: `src/__tests__/ui-audit-register.test.ts` | P1.T3 | P1 |
| FR-3 | AC-5 | automated test: `npm run test:ui` | P4.T7 | P4 |
| FR-3 | AC-6 | automated test: `npm run test:ui` (interaction cases) | P4.T7 | P4 |
| FR-4 | AC-7 | automated test: `npm run test:ui` | P5.T6 | P5 |
| FR-4 | AC-8 | automated test: unit test of the helper and `npm run test:ui` (interaction cases) | P3.T2 | P3 |
| FR-4 | AC-14 | manual check: owner | P1.T4 | P1 |
| FR-4 | AC-21 | automated test: `npm run test:ui`, with the baseline diff in the pull request | P2.T3 | P2 |
| FR-5 | AC-9 | automated test: `npm run test:ui` (interaction cases) | P3.T3 | P3 |
| FR-5 | AC-10 | automated test: `npm run test:ui` (interaction cases) | P3.T4 | P3 |
| FR-6 | AC-11 | automated test: `npm run test:ui` and `src/__tests__/palette.test.ts` | P3.T5 | P3 |
| FR-7 | AC-12 | automated test: `npm run test:ui` | P6.T1 | P6 |
| FR-8 | AC-13 | automated test: `npm run test:ui` (one extra locale run on one width) | P3.T6 | P3 |
| FR-9 | AC-14 | manual check: owner | P1.T4 | P1 |
| FR-9 | AC-15 | manual check: owner, completeness by `ui-audit-register.test.ts` | P7.T2 | P7 |
| FR-10 | AC-16 | automated test: `ui-audit-register.test.ts` | P8.T3 | P8 |
| FR-11 | AC-17 | automated test for the widget list, review for the rules | P8.T2 | P8 |
| NFR-1 | AC-18 | automated test: `src/__tests__/payload-compat.test.ts` | P2.T4 | P2 |
| NFR-2 | AC-8 | automated test: unit test of the helper and `npm run test:ui` (interaction cases) | P3.T2 | P3 |
| NFR-2 | AC-20 | automated test: `npm run test:ui` (interaction cases, on the exported SVG) | P5.T4 | P5 |
| NFR-3 | AC-3 | metric: job duration in GitHub Actions | P1.T2 | P1 |
| NFR-4 | AC-19 | manual check: owner, and `src/__tests__/palette.test.ts` | P8.T3 | P8 |

## 9. Risks

| Risk | Likelihood | Impact | Mitigation | Task |
|---|---|---|---|---|
| The stack stays unmerged | medium | phase 2 waits | Q1 default; phase 1 is independent | — |
| Detectors give false positives | high | noise, distrust | seeded and clean fixtures; not required at first | P1.T1 |
| The matrix is too slow | medium | CI time | parallel pages; axe at one width | P1.T1 |
| A shared change breaks a widget nobody opened | medium | regression | the check runs on every consumer | P1.T2 |
| Hosts cap the frame height | medium | nested scrolling | spike before the shared fixes | P1.T4 |
| Manual findings exceed phase 8 | medium | more tasks | P8.T1 adds them through an approved revision | P8.T1 |
| Largest presets slow the check | medium | CI time | measured again, with a fallback, in P2.T3 and before the gate in P6.T3 | P2.T3, P6.T3 |

## 10. Change log

| Version | Date | Change | Reason |
|---|---|---|---|
| 0.1 | 2026-12-24 | Plan created | — |
| 0.2 | 2026-12-24 | First full graph | Step 5: plan written |
| 0.3 | 2026-12-24 | Phases regrouped to seven; six review blockers and ten warnings addressed | Plan critic, pass 1 |
| 0.4 | 2026-12-24 | Phases regrouped to eight; second-pass blockers and warnings addressed | Plan critic, pass 2 |
| 0.5 | 2026-12-24 | Last blocker and warnings of the third review pass addressed | Plan critic, pass 3 |
| 1.0 | 2026-12-24 | Approved by the owner | — |

## 11. Scout observations

Seen on 2026-12-24 on the head of #80, 354 renders in Chromium. Paths are relative to `src/widgets/`.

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
