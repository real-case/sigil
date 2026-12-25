// render_funnel: ordered stages as bars sized by how many reached each one.
//
// Design choices, each from the dataviz research behind Phase 2:
// - Bars are left-aligned on a shared baseline, not centred into a trapezoid.
//   Length from a common edge is the channel people compare most accurately;
//   a centred funnel shape is decoration that halves that accuracy.
// - One hue, ordinal: the stages are one measure at successive points, so they
//   step down the theme's sequential ramp (darkest first) instead of taking
//   eight categorical colours that would claim they are different things.
// - What a stage lost stays visible as a faint "ghost" of the previous bar, so
//   the leak is a shape, not only a number.
// - The worst step is called out in words as well as colour (WCAG 1.4.1).
// - A stage larger than the one before it is drawn at its real size and
//   labelled "grew", not capped — see funnel-math.ts.

import { useMemo, useRef, useState } from "react";
import type { FunnelPayload } from "../../shared/payloads.js";
import { useTheme, type ChartDesignTokens } from "../shared/theme.js";
import { ChartHeader } from "../shared/ChartHeader.js";
import { Toolbar, ToolbarButton, CsvIcon, PngIcon } from "../shared/Toolbar.js";
import { SigilTooltip, type TooltipRow } from "../shared/SigilTooltip.js";
import { EmptyState } from "../shared/EmptyState.js";
import { fmtNumber, fmtCompact } from "../shared/chart-text.js";
import { rampAt } from "../shared/color-scale.js";
import { chartLabel, countOf } from "../shared/chart-label.js";
import { useRovingFocus } from "../shared/roving-focus.js";
import { useMarkMenu } from "../shared/MarkMenu.js";
import { fitText, measureText, useFontLoads, type TextFont } from "../shared/fit-text.js";
import { CategoryTick } from "../shared/CategoryTick.js";
import { keepClear, layoutCategoryAxis } from "../shared/label-layout.js";
import { useContainerWidth } from "../shared/use-container-width.js";
import { toCsv, copyText, copySvgAsPng, type CsvCell } from "../shared/export-utils.js";
import { fmtConversion, funnelLayout, type FunnelRow } from "./funnel-math.js";

const ROW_HEIGHT = 34;
const DROP_GAP = 22;
const BAR_RADIUS = 4;
const NAME_MIN = 84;
const NAME_MAX = 200;
const NAME_GAP = 12;
const VALUE_GAP = 10;
/** With less room than this beside the names and values, they go above the bar. */
const BAR_MIN = 140;
const STACKED_HEAD = 18;
const STACKED_BAR = 16;
const COLUMN_PLOT_HEIGHT = 240;
const COLUMN_TOP = 44;
const CAPTION_MAX_CHARS = 40;
const COLUMN_GAP_RATIO = 0.34;
const GHOST_OPACITY = 0.22;
const UNSELECTED_OPACITY = 0.35;
// The ramp's lightest steps sink into the surface; stop short of them.
const RAMP_FLOOR = 2;

/** The first way to write something that fits, or nothing. */
const firstFit = (texts: readonly string[], room: number, font: TextFont): string =>
  texts.find((text) => measureText(text, font) <= room) ?? "";

/** 54.0% as 54%, without turning a loss into none or all. */
function roughShare(share: number): string {
  if (share > 0 && share < 0.01) return "<1%";
  if (share < 1 && share > 0.99) return ">99%";
  return `${Math.round(share * 100)}%`;
}

/** Stage i of n on the sequential ramp, darkest (highest) first. */
export function stageColor(tokens: ChartDesignTokens, i: number, n: number): string {
  const top = tokens.sequential.length - 1;
  const t = n <= 1 ? 0 : i / (n - 1);
  return rampAt(tokens.sequential, top - t * (top - RAMP_FLOOR));
}

interface TooltipState {
  index: number;
  x: number;
  y: number;
}

export function FunnelView({ payload }: { payload: FunnelPayload }) {
  const tokens = useTheme();
  const canvasRef = useRef<HTMLDivElement>(null);
  const width = useContainerWidth(canvasRef);
  useFontLoads();
  const [selected, setSelected] = useState<number | null>(null);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  // Defaults mirror the render_funnel handler, for the tile path where no
  // handler ran. See the note atop shared/payloads.ts.
  const { title, steps, orientation = "horizontal", showDropOff = true, valueLabel } = payload;
  const isVertical = orientation === "vertical";
  const layout = useMemo(() => funnelLayout(steps), [steps]);
  const menu = useMarkMenu(title, payload.followUps);

  const markOf = (i: number) => {
    const row = layout.rows[i]!;
    return {
      label: row.label,
      value: `step ${i + 1} of ${layout.rows.length}, ${fmtNumber(row.value)}${valueLabel ? ` ${valueLabel}` : ""}, ${fmtConversion(row.ofFirst)} of first`,
    };
  };

  const activate = (i: number, anchor: Element) => {
    if (menu.open) menu.open(markOf(i), anchor);
    else setSelected((prev) => (prev === i ? null : i));
  };

  const roving = useRovingFocus<SVGGElement>({
    count: steps.length,
    onActivate: (i) => {
      const el = canvasRef.current?.querySelector(`[data-step="${i}"]`);
      if (el) activate(i, el);
    },
  });

  if (steps.length === 0) {
    return (
      <div className="sigil-root">
        <ChartHeader title={title} />
        <EmptyState title="No data to display" description="The payload was empty." />
      </div>
    );
  }

  const { rows, max, biggestDrop } = layout;
  const last = rows[rows.length - 1]!;
  const overall = rows.length > 1 ? last.ofFirst : null;

  const copyCsv = () => {
    const header = ["stage", valueLabel ?? "value", "% of first", "% of previous", "lost", "conversion time"];
    const body: CsvCell[][] = rows.map((r, i) => [
      r.label,
      r.value,
      r.ofFirst === null ? "" : (r.ofFirst * 100).toFixed(2),
      r.ofPrevious === null ? "" : (r.ofPrevious * 100).toFixed(2),
      r.lost,
      i === 0 ? "" : (steps[i]?.conversionTime ?? ""),
    ]);
    return copyText(toCsv(header, body));
  };

  const copyPng = async () => {
    const svg = canvasRef.current?.querySelector("svg");
    if (!svg) throw new Error("Chart SVG not found");
    await copySvgAsPng(svg as SVGSVGElement, "funnel", tokens.surfaces.bg);
  };

  const tooltipRows = (i: number): TooltipRow[] => {
    const r = rows[i]!;
    const color = stageColor(tokens, i, rows.length);
    const out: TooltipRow[] = [
      { color, name: valueLabel ?? "value", value: fmtNumber(r.value) },
      { color, name: "of first", value: fmtConversion(r.ofFirst) },
    ];
    if (i > 0) {
      out.push({ color, name: "of previous", value: fmtConversion(r.ofPrevious) });
      out.push(
        r.grew
          ? { color: tokens.texts.muted, name: "grew by", value: fmtNumber(r.value - rows[i - 1]!.value) }
          : { color: tokens.texts.muted, name: "lost", value: fmtNumber(r.lost) },
      );
      const time = steps[i]?.conversionTime;
      if (time) out.push({ color: tokens.texts.muted, name: "time from previous", value: time });
    }
    return out;
  };

  const ariaFor = (r: FunnelRow, i: number) => {
    const parts = [
      `Step ${i + 1}, ${r.label}: ${fmtNumber(r.value)}${valueLabel ? ` ${valueLabel}` : ""}`,
      `${fmtConversion(r.ofFirst)} of first`,
    ];
    if (i > 0) parts.push(`${fmtConversion(r.ofPrevious)} of previous`);
    if (r.grew) parts.push("larger than the previous step");
    if (showDropOff && i === biggestDrop) parts.push("largest drop");
    const time = i > 0 ? steps[i]?.conversionTime : undefined;
    if (time) parts.push(`time from previous ${time}`);
    return parts.join(", ");
  };

  /** Ways to say what happened before stage i, the fullest first. */
  const dropTexts = (i: number): string[] => {
    if (i === 0 || !showDropOff) return [];
    const r = rows[i]!;
    if (r.grew) return [`▲ grew ${fmtConversion(r.ofPrevious === null ? null : r.ofPrevious - 1)}`];
    if (r.ofPrevious === null) return [];
    const kept = `↓ ${fmtConversion(r.ofPrevious)}`;
    const lost = ` · −${fmtCompact(r.lost)}`;
    const time = steps[i]?.conversionTime ? ` · ${steps[i].conversionTime}` : "";
    const worst = i === biggestDrop ? " · largest drop" : "";
    return [
      `${kept} continued${lost}${time}${worst}`,
      `${kept} continued${lost}${worst}`,
      `${kept}${lost}${worst}`,
      `${kept}${worst}`,
      kept,
    ];
  };

  const markStyle = { cursor: "pointer", outline: "none" } as const;
  const opacityOf = (i: number) => (selected === null || selected === i ? 1 : UNSELECTED_OPACITY);
  // The menu sits where the tooltip would; while it is open the tooltip waits.
  const showTip = (i: number, x: number, y: number) => {
    if (!menu.element) setTooltip({ index: i, x, y });
  };
  const hideTip = () => setTooltip(null);
  const focusTip = (i: number, el: Element) => {
    const box = el.getBoundingClientRect();
    showTip(i, box.left + box.width / 2, box.bottom);
  };

  const textStyle = {
    fontFamily: tokens.typography.family.sans,
    fontSize: 13,
    fill: tokens.texts.primary,
  };
  const numStyle = {
    fontFamily: tokens.typography.family.mono,
    fontSize: 12,
    fontVariantNumeric: "tabular-nums" as const,
    fill: tokens.texts.primary,
  };
  const mutedStyle = {
    fontFamily: tokens.typography.family.mono,
    fontSize: 11,
    fontVariantNumeric: "tabular-nums" as const,
    fill: tokens.texts.muted,
  };
  const callout = tokens.semantic.warning.text;

  /**
   * Props every step's focusable group shares, whichever orientation draws it.
   * role="button" on an SVG <g>: a real <button> cannot exist inside <svg>.
   */
  const stepProps = (i: number) => {
    const { ref, tabIndex, onFocus, onKeyDown } = roving.itemProps(i);
    return {
      ref,
      tabIndex,
      "data-step": i,
      className: "sigil-mark",
      role: "button",
      "aria-label": ariaFor(rows[i]!, i),
      "aria-pressed": menu.open ? undefined : selected === i,
      "aria-haspopup": menu.open ? ("menu" as const) : undefined,
      style: markStyle,
      onKeyDown,
      onFocus: (e: React.FocusEvent<SVGGElement>) => {
        onFocus();
        focusTip(i, e.currentTarget);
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

  const svgLabel = chartLabel(
    title,
    "funnel chart",
    `${countOf(rows.length, "stage")}${overall !== null ? `, ${fmtConversion(overall)} overall` : ""}`,
  );

  let svg: React.ReactNode = null;
  if (width > 0 && !isVertical) {
    const shareOf = (r: FunnelRow, i: number) => (i === 0 ? "start" : `${fmtConversion(r.ofFirst)} of first`);
    const widest = (texts: string[], font: TextFont) => Math.max(...texts.map((text) => measureText(text, font)));
    const valueW =
      VALUE_GAP + Math.ceil(Math.max(widest(rows.map((r) => fmtNumber(r.value)), numStyle), widest(rows.map(shareOf), mutedStyle)));
    const nameW = Math.min(NAME_MAX, Math.max(NAME_MIN, Math.ceil(widest(rows.map((r) => r.label), textStyle)) + NAME_GAP));
    const stacked = width - nameW - valueW < BAR_MIN;

    const x0 = stacked ? 0 : nameW;
    const plotW = stacked ? width : width - nameW - valueW;
    const rowHeight = stacked ? STACKED_HEAD + STACKED_BAR : ROW_HEIGHT;
    const barY = stacked ? STACKED_HEAD : 4;
    const barH = stacked ? STACKED_BAR : ROW_HEIGHT - 8;
    const rowPitch = rowHeight + (showDropOff ? DROP_GAP : 8);
    const height = rows.length * rowPitch - (showDropOff ? DROP_GAP : 8) + 8;
    const scale = (v: number) => (max > 0 ? (v / max) * plotW : 0);
    const calloutStyle = { ...mutedStyle, fill: callout, fontWeight: 600 };
    svg = (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: "block", maxWidth: "100%" }} aria-label={svgLabel}>
        {rows.map((r, i) => {
          const y = i * rowPitch;
          const prev = i > 0 ? rows[i - 1]!.value : 0;
          const w = Math.max(r.value > 0 ? 2 : 0, scale(r.value));
          const isWorst = showDropOff && i === biggestDrop;
          const dropStyle = isWorst ? calloutStyle : mutedStyle;
          const drop = firstFit(dropTexts(i), width - x0, dropStyle);
          const value = fmtNumber(r.value);
          const share = shareOf(r, i);
          const color = stageColor(tokens, i, rows.length);
          const valueRoom = measureText(value, numStyle) + VALUE_GAP + measureText(share, mutedStyle);
          return (
            <g key={`${r.label}-${i}`}>
              {drop && (
                <text x={x0} y={y - DROP_GAP / 2 + 4} style={dropStyle}>
                  {drop}
                </text>
              )}
              <g {...stepProps(i)} opacity={opacityOf(i)}>
                <rect x={0} y={y} width={width} height={rowHeight} fill="transparent" />
                {stacked ? (
                  <>
                    <text x={0} y={y + STACKED_HEAD / 2} dominantBaseline="central" style={textStyle}>
                      {fitText(r.label, width - valueRoom - NAME_GAP, textStyle)}
                    </text>
                    <text
                      x={width - VALUE_GAP - measureText(share, mutedStyle)}
                      y={y + STACKED_HEAD / 2}
                      textAnchor="end"
                      dominantBaseline="central"
                      style={numStyle}
                    >
                      {value}
                    </text>
                    <text x={width} y={y + STACKED_HEAD / 2} textAnchor="end" dominantBaseline="central" style={mutedStyle}>
                      {share}
                    </text>
                  </>
                ) : (
                  <>
                    <text x={x0 - NAME_GAP} y={y + ROW_HEIGHT / 2} textAnchor="end" dominantBaseline="central" style={textStyle}>
                      {fitText(r.label, nameW - NAME_GAP, textStyle)}
                    </text>
                    <text x={x0 + plotW + VALUE_GAP} y={y + ROW_HEIGHT / 2 - 7} dominantBaseline="central" style={numStyle}>
                      {value}
                    </text>
                    <text x={x0 + plotW + VALUE_GAP} y={y + ROW_HEIGHT / 2 + 8} dominantBaseline="central" style={mutedStyle}>
                      {share}
                    </text>
                  </>
                )}
                {i > 0 && prev > r.value && (
                  <rect x={x0} y={y + barY} width={scale(prev)} height={barH} rx={BAR_RADIUS} fill={color} fillOpacity={GHOST_OPACITY} />
                )}
                <rect
                  x={x0}
                  y={y + barY}
                  width={w}
                  height={barH}
                  rx={BAR_RADIUS}
                  fill={color}
                  stroke={isWorst ? callout : undefined}
                  strokeWidth={isWorst ? 1.5 : undefined}
                />
              </g>
            </g>
          );
        })}
      </svg>
    );
  } else if (width > 0) {
    const n = rows.length;
    const nameStyle = { ...textStyle, fontSize: 12 };
    const names = layoutCategoryAxis({ names: rows.map((r) => r.label), width, left: 0, right: 0, font: nameStyle });
    const slot = (width - names.lead) / n;
    const colW = Math.max(4, slot * (1 - COLUMN_GAP_RATIO));
    const base = COLUMN_TOP + COLUMN_PLOT_HEIGHT;
    const height = base + names.height + 8;
    const scale = (v: number) => (max > 0 ? (v / max) * COLUMN_PLOT_HEIGHT : 0);
    const centre = (i: number) => names.lead + slot * i + slot / 2;
    const topOf = (i: number) => base - Math.max(scale(rows[i]!.value), i > 0 ? scale(rows[i - 1]!.value) : 0);

    const shares = (exact: boolean) =>
      rows.map((r, i) => {
        if (i === 0) return "start";
        if (r.grew && showDropOff) return exact ? "▲ grew" : "▲";
        const share = showDropOff ? r.ofPrevious : r.ofFirst;
        if (share === null) return "";
        return `${showDropOff ? "↓ " : ""}${exact ? fmtConversion(share) : roughShare(share)}`;
      });
    // Bold runs widest, and any of them can be the largest drop.
    const shareFont = { ...mutedStyle, fontWeight: 600 };
    const exact = shares(true);
    const notes = exact.every((text) => measureText(text, shareFont) + 4 <= slot) ? exact : shares(false);
    // The two lines above a column stay or go together: the first and the last
    // stage and the largest drop before the rest.
    const boxes = rows.map((r, i) => {
      const half = Math.max(measureText(fmtCompact(r.value), numStyle), measureText(notes[i]!, shareFont)) / 2;
      return { left: centre(i) - half, right: centre(i) + half, top: topOf(i) - 34, bottom: topOf(i) - 5 };
    });
    const first = [0, n - 1, ...(biggestDrop >= 0 ? [biggestDrop] : [])];
    const labelled = keepClear(boxes, [], [...new Set([...first, ...rows.keys()])]);
    svg = (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: "block", maxWidth: "100%" }} aria-label={svgLabel}>
        {rows.map((r, i) => {
          const cx = centre(i);
          const x = cx - colW / 2;
          const h = Math.max(r.value > 0 ? 2 : 0, scale(r.value));
          const prevH = i > 0 ? scale(rows[i - 1]!.value) : 0;
          const isWorst = showDropOff && i === biggestDrop;
          const color = stageColor(tokens, i, n);
          return (
            <g key={`${r.label}-${i}`} {...stepProps(i)} opacity={opacityOf(i)}>
              <rect x={cx - slot / 2} y={0} width={slot} height={height} fill="transparent" />
              {i > 0 && prevH > h && (
                <rect x={x} y={base - prevH} width={colW} height={prevH} rx={BAR_RADIUS} fill={color} fillOpacity={GHOST_OPACITY} />
              )}
              <rect
                x={x}
                y={base - h}
                width={colW}
                height={h}
                rx={BAR_RADIUS}
                fill={color}
                stroke={isWorst ? callout : undefined}
                strokeWidth={isWorst ? 1.5 : undefined}
              />
              {labelled.has(i) && (
                <>
                  <text x={cx} y={topOf(i) - 22} textAnchor="middle" style={numStyle}>
                    {fmtCompact(r.value)}
                  </text>
                  <text
                    x={cx}
                    y={topOf(i) - 8}
                    textAnchor="middle"
                    style={{ ...mutedStyle, fill: isWorst ? callout : mutedStyle.fill, fontWeight: isWorst ? 600 : 400 }}
                  >
                    {notes[i]}
                  </text>
                </>
              )}
              <CategoryTick x={cx} y={base + 8} text={names.texts[i]!} name={r.label} tilt={names.tilt} style={nameStyle} />
            </g>
          );
        })}
      </svg>
    );
  }

  const ends = `${rows[0]!.label} → ${last.label}`;
  const worst = biggestDrop >= 0 && showDropOff ? rows[biggestDrop] : undefined;

  return (
    <div className="sigil-root">
      <ChartHeader
        title={title}
        kpi={
          overall !== null
            ? { value: fmtConversion(overall), caption: ends.length <= CAPTION_MAX_CHARS ? ends : "first to last stage" }
            : { value: fmtCompact(rows[0]!.value), caption: valueLabel ?? "total" }
        }
      >
        <Toolbar>
          <ToolbarButton icon={<CsvIcon />} label="Copy CSV" onAction={copyCsv} />
          <ToolbarButton icon={<PngIcon />} label="Copy PNG" onAction={copyPng} />
        </Toolbar>
      </ChartHeader>
      <div className="sigil-canvas" ref={canvasRef} style={{ position: "relative" }}>
        {svg}
      </div>
      {worst && (
        <div className="sigil-caption">
          Largest drop: {rows[biggestDrop - 1]!.label} → {worst.label}, {fmtConversion(worst.ofPrevious)} continued
        </div>
      )}
      {tooltip && rows[tooltip.index] && (
        <div style={{ position: "fixed", left: tooltip.x + 12, top: tooltip.y + 12, pointerEvents: "none", zIndex: 10 }}>
          <SigilTooltip active label={rows[tooltip.index]!.label} payload={tooltipRows(tooltip.index)} />
        </div>
      )}
      {menu.element}
    </div>
  );
}
