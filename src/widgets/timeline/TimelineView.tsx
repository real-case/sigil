// render_timeline: intervals in lanes — Gantt-style bars or a state timeline
// (plan task 4.5, program item 13).
//
// - Without `state` every bar takes one accent colour: the lane label already
//   says what a bar is, so a colour per lane would only repeat it.
// - With `state`, colour means state. Declared tones map to the status tokens
//   (success / warning / danger / info / neutral), so "down" can never come out
//   green; untoned states take categorical slots. The legend always names
//   them, and every bar's accessible name says its state in words (WCAG 1.4.1).
// - An open-ended item runs to the next change in its lane, then to `now`,
//   then to the end of the chart, and its tooltip says the end was inferred.
// - Times print in UTC; see time-scale.ts.

import { useMemo, useRef, useState } from "react";
import type { StateTone, TimelinePayload } from "../../shared/payloads.js";
import { useTheme, seriesColor, type ChartDesignTokens } from "../shared/theme.js";
import { ChartHeader } from "../shared/ChartHeader.js";
import { Toolbar, ToolbarButton, CsvIcon, PngIcon } from "../shared/Toolbar.js";
import { SigilTooltip, type TooltipRow } from "../shared/SigilTooltip.js";
import { EmptyState } from "../shared/EmptyState.js";
import { chartLabel, countOf } from "../shared/chart-label.js";
import { useRovingFocus } from "../shared/roving-focus.js";
import { useMarkMenu } from "../shared/MarkMenu.js";
import { haloStyle } from "../shared/chart-text.js";
import { inkOn } from "../shared/ink.js";
import { CategoryTick } from "../shared/CategoryTick.js";
import { fitText, measureText, useFontLoads } from "../shared/fit-text.js";
import { layoutRowAxis, packRows } from "../shared/label-layout.js";
import { useContainerWidth } from "../shared/use-container-width.js";
import { toCsv, copyText, copySvgAsPng, type CsvCell } from "../shared/export-utils.js";
import {
  fmtDuration,
  fmtTime,
  hasClock,
  numberTicks,
  timeKind,
  timeTicks,
  timelineLayout,
  toTime,
  type ResolvedItem,
} from "./time-scale.js";

const LANE = 30;
const BAR = 18;
const AXIS = 28;
/** Rows above the lanes for the names of the markers, and their height. */
const MARKER_ROWS = 3;
const MARKER_ROW = 14;
const MARKER_GAP = 4;
const RIGHT_PAD = 18;
const BAR_TEXT_INSET = 6;
const UNSELECTED_OPACITY = 0.35;

/** Fill for a tone: the status token's text member is tuned for contrast on the surface. */
export function toneFill(tokens: ChartDesignTokens, tone: StateTone): string {
  if (tone === "neutral") return tokens.borders.strong;
  return tokens.semantic[tone].text;
}

/** State name → colour: declared tones first, then categorical slots in first-seen order. */
export function stateColors(tokens: ChartDesignTokens, payload: TimelinePayload): Map<string, string> {
  const colors = new Map<string, string>();
  let slot = 0;
  for (const s of payload.states ?? []) {
    colors.set(s.name, s.tone ? toneFill(tokens, s.tone) : seriesColor(tokens, slot++, "cycle"));
  }
  for (const it of payload.items) {
    if (it.state && !colors.has(it.state)) colors.set(it.state, seriesColor(tokens, slot++, "cycle"));
  }
  return colors;
}

interface TooltipState {
  index: number;
  x: number;
  y: number;
}

export function TimelineView({ payload }: { payload: TimelinePayload }) {
  const tokens = useTheme();
  const canvasRef = useRef<HTMLDivElement>(null);
  const width = useContainerWidth(canvasRef);
  useFontLoads();
  const [selected, setSelected] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const { title, unit, milestones } = payload;
  const kind = timeKind(payload);
  const clock = kind === "date" && hasClock(payload);
  const layout = useMemo(() => timelineLayout(payload), [payload]);
  const colors = useMemo(() => stateColors(tokens, payload), [tokens, payload]);
  const usesState = payload.items.some((i) => i.state);
  const menu = useMarkMenu(title, payload.followUps);

  const { rows, items, min, max, now } = layout;
  const fmtT = (t: number) => fmtTime(t, kind, clock, unit);

  const describe = (r: ResolvedItem) => {
    const name = r.item.label ?? r.item.state ?? r.row;
    const span = `${fmtT(r.start)} – ${r.open ? `${fmtT(r.end)} (open)` : fmtT(r.end)}`;
    return { name, span, duration: fmtDuration(r.end - r.start, kind, unit) };
  };

  const activate = (i: number, anchor: Element) => {
    const r = items[i];
    if (!r) return;
    if (menu.open) {
      const d = describe(r);
      menu.open(
        { label: `${r.row}: ${d.name}`, value: `${d.span}, ${d.duration}` },
        anchor,
      );
    } else {
      setSelected((prev) => (prev === i ? null : i));
    }
  };

  const roving = useRovingFocus<SVGGElement>({
    count: items.length,
    onActivate: (i) => {
      const el = canvasRef.current?.querySelector(`[data-item="${i}"]`);
      if (el) activate(i, el);
    },
  });

  if (items.length === 0) {
    return (
      <div className="sigil-root">
        <ChartHeader title={title} />
        <EmptyState title="No data to display" description="The payload had no intervals." />
      </div>
    );
  }

  const numStyle = {
    fontFamily: tokens.typography.family.mono,
    fontSize: 11,
    fontVariantNumeric: "tabular-nums" as const,
    fill: tokens.texts.muted,
  };
  const laneStyle = { fontFamily: tokens.typography.family.sans, fontSize: 12, fill: tokens.texts.primary };
  const barTextStyle = { fontFamily: tokens.typography.family.sans, fontSize: 11 };

  const lanes = layoutRowAxis({ names: rows, width, height: rows.length * LANE, font: laneStyle });
  const labelW = lanes.width;
  const plotW = Math.max(120, width - labelW - RIGHT_PAD);
  const xOf = (t: number) => labelW + ((t - min) / (max - min)) * plotW;

  // The names of the lines across all lanes, "now" among them, share the rows
  // above the lanes, so that two close to each other are not printed as one.
  const markers = [
    ...(milestones ?? []).filter((m) => !m.row).map((m) => ({ x: xOf(toTime(m.at)), name: `◆ ${m.label}`, isNow: false })),
    ...(now === undefined ? [] : [{ x: xOf(now), name: "Now", isNow: true }]),
  ].sort((a, b) => a.x - b.x);
  const markerFont = { ...numStyle, fontWeight: 600 };
  const markerNames = packRows(
    markers.map(({ x, name }) => ({ x: x + MARKER_GAP, name })),
    MARKER_ROWS,
    width,
    markerFont,
  );
  const topPad = 8 + (1 + Math.max(-1, ...markerNames.map((m) => m.row))) * MARKER_ROW;
  const laneTop = (r: number) => topPad + r * LANE;
  const plotH = rows.length * LANE;
  const height = topPad + plotH + AXIS;
  const approx = Math.max(2, Math.floor(plotW / 110));
  const ticks = kind === "date" ? timeTicks(min, max, approx) : numberTicks(min, max, approx);
  const rowIndex = new Map(rows.map((r, i) => [r, i]));
  const accent = tokens.series[0]!;
  const fillOf = (r: ResolvedItem) => (r.item.state ? (colors.get(r.item.state) ?? accent) : accent);


  const copyCsv = () => {
    const body: CsvCell[][] = items.map((r) => [
      r.row,
      r.item.label ?? "",
      r.item.state ?? "",
      kind === "date" ? new Date(r.start).toISOString() : r.start,
      kind === "date" ? new Date(r.end).toISOString() : r.end,
      r.open ? "inferred" : "",
    ]);
    return copyText(toCsv(["row", "label", "state", "start", "end", "end source"], body));
  };
  const copyPng = async () => {
    const svg = canvasRef.current?.querySelector("svg");
    if (!svg) throw new Error("Chart SVG not found");
    await copySvgAsPng(svg as SVGSVGElement, "timeline", tokens.surfaces.bg);
  };

  const showTip = (i: number, x: number, y: number) => {
    if (!menu.element) setTooltip({ index: i, x, y });
  };
  const hideTip = () => setTooltip(null);

  /** role="button" on an SVG <g>: a real <button> cannot exist inside <svg>. */
  const itemProps = (i: number, aria: string) => {
    const { ref, tabIndex, onFocus, onKeyDown } = roving.itemProps(i);
    return {
      ref,
      tabIndex,
      "data-item": i,
      className: "sigil-mark",
      role: "button",
      "aria-label": aria,
      "aria-pressed": menu.open ? undefined : selected === i,
      "aria-haspopup": menu.open ? ("menu" as const) : undefined,
      opacity: selected === null || selected === i ? 1 : UNSELECTED_OPACITY,
      style: { cursor: "pointer", outline: "none" },
      onKeyDown,
      onFocus: (e: React.FocusEvent<SVGGElement>) => {
        onFocus();
        const box = e.currentTarget.getBoundingClientRect();
        showTip(i, box.left + box.width / 2, box.bottom);
      },
      onBlur: hideTip,
      onMouseEnter: (e: React.MouseEvent) => showTip(i, e.clientX, e.clientY),
      onMouseMove: (e: React.MouseEvent) => showTip(i, e.clientX, e.clientY),
      onMouseLeave: hideTip,
      onClick: (e: React.MouseEvent<SVGGElement>) => {
        hideTip();
        activate(i, e.currentTarget);
      },
    };
  };

  const tooltipRows = (r: ResolvedItem): TooltipRow[] => {
    const d = describe(r);
    const color = fillOf(r);
    const out: TooltipRow[] = [];
    if (r.item.state) out.push({ color, name: "state", value: r.item.state });
    out.push({ color, name: "from", value: fmtT(r.start) });
    out.push({ color, name: r.open ? "until (inferred)" : "until", value: fmtT(r.end) });
    out.push({ color: tokens.texts.muted, name: "duration", value: d.duration });
    return out;
  };

  const laneMilestones = (milestones ?? []).filter((m) => m.row);
  const totalSpan = fmtDuration(max - min, kind, unit);

  return (
    <div className="sigil-root">
      <ChartHeader title={title} kpi={{ value: String(items.length), caption: `${items.length === 1 ? "interval" : "intervals"} · ${totalSpan}` }}>
        <Toolbar>
          <ToolbarButton icon={<CsvIcon />} label="Copy CSV" onAction={copyCsv} />
          <ToolbarButton icon={<PngIcon />} label="Copy PNG" onAction={copyPng} />
        </Toolbar>
      </ChartHeader>
      <div className="sigil-canvas" ref={canvasRef} style={{ position: "relative", minHeight: 0 }}>
        {width > 0 && (
          <svg
            width={width}
            height={height}
            viewBox={`0 0 ${width} ${height}`}
            style={{ display: "block", maxWidth: "100%" }}
            aria-label={chartLabel(
              title,
              usesState ? "state timeline" : "timeline",
              `${countOf(rows.length, "lane")}, ${countOf(items.length, "interval")}, ${fmtT(min)} to ${fmtT(max)}`,
            )}
          >
            {rows.map((r, i) => (
              <g key={`lane-${r}`}>
                {i % 2 === 1 && (
                  <rect x={labelW} y={laneTop(i)} width={plotW} height={LANE} fill={tokens.surfaces.surfaceSunken} opacity={0.6} />
                )}
                <CategoryTick x={labelW - 10} y={laneTop(i) + LANE / 2} text={lanes.texts[i] ?? ""} name={r} side="left" style={laneStyle} />
              </g>
            ))}
            {ticks.map((t) => (
              <g key={`tick-${t.at}`}>
                <line x1={xOf(t.at)} x2={xOf(t.at)} y1={topPad} y2={topPad + plotH} stroke={tokens.chartLines.grid} />
                <text x={xOf(t.at)} y={topPad + plotH + 16} textAnchor="middle" style={numStyle}>
                  {t.label}
                </text>
              </g>
            ))}
            {items.map((r, i) => {
              const lane = rowIndex.get(r.row) ?? 0;
              const x = xOf(r.start);
              const w = Math.max(3, xOf(r.end) - x - (usesState ? 1 : 0));
              const y = laneTop(lane) + (LANE - BAR) / 2;
              const fill = fillOf(r);
              const name = r.item.label ?? (usesState ? r.item.state : undefined) ?? "";
              const text = fitText(name, w - 2 * BAR_TEXT_INSET, barTextStyle);
              const d = describe(r);
              return (
                <g
                  key={`item-${r.index}`}
                  {...itemProps(
                    i,
                    `${r.row}: ${d.name}${r.item.state && r.item.label ? `, ${r.item.state}` : ""}, ${d.span}, ${d.duration}`,
                  )}
                >
                  <rect x={x} y={y} width={w} height={BAR} rx={usesState ? 2 : 4} fill={fill} />
                  {r.open && !usesState && (
                    <rect
                      x={x + w - Math.min(14, w / 2)}
                      y={y}
                      width={Math.min(14, w / 2)}
                      height={BAR}
                      fill={tokens.surfaces.surface}
                      opacity={0.35}
                    />
                  )}
                  {text && (
                    <text
                      x={x + BAR_TEXT_INSET}
                      y={y + BAR / 2}
                      dominantBaseline="central"
                      pointerEvents="none"
                      style={{ ...barTextStyle, fill: inkOn(fill) }}
                    >
                      {text}
                    </text>
                  )}
                </g>
              );
            })}
            {markers.map((m, k) => {
              const { text, left, row } = markerNames[k]!;
              const color = m.isNow ? tokens.semantic.danger.text : tokens.texts.secondary;
              return (
                <g key={`marker-${k}`}>
                  <title>{m.name}</title>
                  <line
                    x1={m.x}
                    x2={m.x}
                    y1={topPad - 4 - (text ? row * MARKER_ROW : 0)}
                    y2={topPad + plotH}
                    stroke={color}
                    strokeWidth={m.isNow ? 1.5 : 1}
                    strokeDasharray={m.isNow ? undefined : "4 3"}
                    pointerEvents="none"
                  />
                  {text && (
                    <text
                      x={left}
                      y={topPad - 8 - row * MARKER_ROW}
                      style={{ ...numStyle, ...haloStyle(tokens), fill: color, fontWeight: m.isNow ? 600 : 400 }}
                    >
                      {text}
                    </text>
                  )}
                </g>
              );
            })}
            {laneMilestones.map((m, k) => {
              const lane = rowIndex.get(m.row!) ?? 0;
              const x = xOf(toTime(m.at));
              const cy = laneTop(lane) + LANE / 2;
              // Right of its diamond, or left of it when only that side has room.
              const right = x + 10 + measureText(m.label, numStyle) <= width;
              const text = fitText(m.label, right ? width : x - 10 - labelW, numStyle);
              return (
                <g key={`ms-${k}`}>
                  <title>{m.label}</title>
                  <path
                    d={`M ${x} ${cy - 7} l 7 7 l -7 7 l -7 -7 z`}
                    fill={tokens.texts.primary}
                    stroke={tokens.surfaces.surface}
                    strokeWidth={1.5}
                  />
                  {text && (
                    <text
                      x={right ? x + 10 : x - 10}
                      y={cy - 9}
                      textAnchor={right ? "start" : "end"}
                      style={{ ...numStyle, ...haloStyle(tokens), fill: tokens.texts.secondary }}
                    >
                      {text}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        )}
      </div>
      {usesState && (
        <ul className="sigil-tl-key" aria-label="States">
          {[...colors.entries()].map(([name, color]) => (
            <li key={name}>
              <i style={{ background: color }} aria-hidden="true" />
              {name}
            </li>
          ))}
        </ul>
      )}
      {kind === "date" && clock && <div className="sigil-caption">Times in UTC</div>}
      {tooltip && items[tooltip.index] && (
        <div style={{ position: "fixed", left: tooltip.x + 12, top: tooltip.y + 12, pointerEvents: "none", zIndex: 10 }}>
          <SigilTooltip
            active
            label={`${items[tooltip.index]!.row} · ${describe(items[tooltip.index]!).name}`}
            payload={tooltipRows(items[tooltip.index]!)}
          />
        </div>
      )}
      {menu.element}
    </div>
  );
}
