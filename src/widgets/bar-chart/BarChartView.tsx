import { useEffect, useMemo, useRef } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  LabelList,
  Rectangle,
  useActiveTooltipDataPoints,
} from "recharts";
import type { BarChartPayload, BarDatum } from "../../shared/payloads.js";
import { useTheme, type ChartDesignTokens, seriesColor } from "../shared/theme.js";
import { ChartHeader } from "../shared/ChartHeader.js";
import { Toolbar, ToolbarButton, CsvIcon, PngIcon } from "../shared/Toolbar.js";
import { SigilTooltip } from "../shared/SigilTooltip.js";
import { ValueLegend } from "../shared/ValueLegend.js";
import { EmptyState } from "../shared/EmptyState.js";
import {
  tickTextStyle,
  categoryTextStyle,
  fmtNumber,
  fmtCompact,
  fmtShare,
} from "../shared/chart-text.js";
import { chartLabel, countOf } from "../shared/chart-label.js";
import { CategoryTick } from "../shared/CategoryTick.js";
import { fitText, measureText, useFontLoads } from "../shared/fit-text.js";
import { layoutCategoryAxis, layoutColumnLabels } from "../shared/label-layout.js";
import { useContainerWidth } from "../shared/use-container-width.js";
import { toCsv, copyText, copySvgAsPng } from "../shared/export-utils.js";
import { useLegendState } from "../shared/legend-state.js";
import { referenceHeadroom, referenceMarks } from "../shared/ReferenceLayer.js";
import { SeriesBarView } from "./SeriesBarView.js";
import { WaterfallView } from "./WaterfallView.js";
import { useMarkMenu } from "../shared/MarkMenu.js";
import { ActiveDatumProbe, useChartKeyActivation, type ActiveDatum } from "../shared/chart-activation.js";

const BAR_RADIUS = 7;
const BAR_SIZE = 26;
const ROW_HEIGHT = 62;
/** A row lower than this has no room for its name. */
const ROW_NAME_MIN = 17;
const ROW_NAMES_MAX_PX = 168;
/** The names of the rows never take more of the chart than this. */
const ROW_NAMES_MAX_SHARE = 0.42;
const ROW_NAMES_GAP = 10;
const VALUE_AXIS_WIDTH = 48;
const PLOT_HEIGHT = 360;
const SIDE_MARGIN = 8;
const COLUMN_LABEL_OFFSET = 8;
/** With more columns than this the labels are noise: the legend and tooltip carry the values. */
const COLUMN_LABELS_MAX = 24;
const CATEGORY_GAP = 0.24;
const ROW_LABEL_OFFSET = 10;

function colorFor(
  datum: { color?: string },
  index: number,
  tokens: ChartDesignTokens,
): string {
  return datum.color ?? seriesColor(tokens, index);
}

/**
 * Recharts 3 no longer passes chart state to mouse handlers; the active
 * (tooltip-hovered) band is read via a hook instead. Rendered as a chart
 * child so the hook sees the chart's context; draws nothing.
 */
function ActiveBandBridge({
  data,
  onFocus,
}: {
  data: readonly BarDatum[];
  onFocus: (index: number | null) => void;
}) {
  const points = useActiveTooltipDataPoints();
  const active = points?.[0] as BarDatum | undefined;
  const index = active
    ? (() => {
        const byIdentity = data.indexOf(active);
        return byIdentity >= 0
          ? byIdentity
          : data.findIndex((d) => d.label === active.label);
      })()
    : -1;
  useEffect(() => {
    onFocus(index >= 0 ? index : null);
  }, [index, onFocus]);
  return null;
}

/**
 * `render_bar_chart` draws three shapes: single-series `data` (the original
 * pill-mode chart, unchanged), multi-series `series` (grouped, stacked,
 * percent, with optional line marks), and `variant: "waterfall"` over `data`.
 * The schema makes `data` and `series` mutually exclusive; a tile that
 * reached here carries one or the other.
 */
export function BarChartView({ payload }: { payload: BarChartPayload }) {
  if (payload.series) return <SeriesBarView payload={payload} series={payload.series} />;
  if (payload.variant === "waterfall") return <WaterfallView payload={payload} data={payload.data ?? []} />;
  return <SingleBarView payload={payload} data={payload.data ?? []} />;
}

function SingleBarView({
  payload,
  data,
}: {
  payload: BarChartPayload;
  data: readonly BarDatum[];
}) {
  const tokens = useTheme();
  const { focused, muted, setFocused, toggleMute, opacityFor } =
    useLegendState({ unfocusedOpacity: 0.32 });
  const canvasRef = useRef<HTMLDivElement>(null);
  const width = useContainerWidth(canvasRef);
  useFontLoads();
  const probe = useRef<ActiveDatum | null>(null);
  // Defaults mirror the render_bar_chart handler, for the tile path where no
  // handler ran. See the note atop shared/payloads.ts.
  const { title, orientation = "vertical", xlabel, ylabel, reference } = payload;
  const isHorizontal = orientation === "horizontal";
  // With drill-down a bar opens the follow-up menu and muting stays on the
  // legend, so one click never does two things; without it a bar click mutes,
  // as before.
  const menu = useMarkMenu(title, payload.followUps);
  const openBar = menu.open
    ? (i: number, at: { x: number; y: number }) => {
        const d = data[i];
        if (d) menu.open?.({ label: d.label, value: fmtNumber(d.value) }, at);
      }
    : null;
  useChartKeyActivation(
    canvasRef,
    probe,
    openBar &&
      ((datum, at) => {
        const d = datum as BarDatum;
        const i = data.indexOf(d);
        openBar(i >= 0 ? i : data.findIndex((x) => x.label === d.label), at);
      }),
  );

  const copyCsv = () =>
    copyText(
      toCsv(
        [xlabel ?? "label", ylabel ?? "value"],
        data.map((d) => [d.label, d.value]),
      ),
    );

  const copyPng = async () => {
    const svg = canvasRef.current?.querySelector("svg");
    if (!svg) throw new Error("Chart SVG not found");
    await copySvgAsPng(svg as SVGSVGElement, "bar-chart", tokens.surfaces.bg);
  };

  const { total, maxValue, pillMode, hasMixedSign } = useMemo(() => {
    const max = data.reduce((m, d) => Math.max(m, d.value), 0);
    const anyNegative = data.some((d) => d.value < 0);
    const anyPositive = data.some((d) => d.value > 0);
    return {
      total: data.reduce((sum, d) => sum + d.value, 0),
      maxValue: max,
      // Pill mode is the redesign's default look: lane tracks, fully rounded
      // bars, values at bar ends, no numeric axis. Mixed/negative data falls
      // back to a numeric axis + zero line, where lanes would mislead.
      pillMode: !anyNegative && max > 0,
      hasMixedSign: anyNegative && anyPositive,
    };
  }, [data]);

  if (data.length === 0) {
    return (
      <div className="sigil-root">
        <ChartHeader title={title} />
        <EmptyState title="No data to display" description="The payload was empty." />
      </div>
    );
  }

  const shareable = pillMode && total > 0;

  const chartHeight = isHorizontal
    ? Math.max(220, Math.min(data.length * ROW_HEIGHT + 16, 560))
    : PLOT_HEIGHT;

  const tickStyle = tickTextStyle(tokens);
  const categoryStyle = categoryTextStyle(tokens);
  const valueAxisLabel = (isHorizontal ? xlabel : ylabel) ?? "value";
  const caption = [xlabel, ylabel].filter(Boolean).join(" · ");
  const endLabelStyle = {
    fontFamily: tokens.typography.family.mono,
    fontSize: isHorizontal ? 13 : 12,
    fontWeight: 500,
    fontVariantNumeric: "tabular-nums" as const,
    fill: tokens.texts.primary,
  };

  // Vertical pill mode needs headroom for the labels on top of the bars.
  const top = (!isHorizontal && pillMode ? 24 : 8) + referenceHeadroom(reference);
  const names = data.map((d) => d.label);
  const nameOf = (index: number) => names[index] ?? "";

  const columns = isHorizontal
    ? null
    : layoutCategoryAxis({
        names,
        width,
        left: SIDE_MARGIN + (pillMode ? 0 : VALUE_AXIS_WIDTH),
        right: SIDE_MARGIN,
        font: categoryStyle,
      });
  const rowNamesPx = Math.min(ROW_NAMES_MAX_PX, width * ROW_NAMES_MAX_SHARE);
  const rowTexts = isHorizontal ? names.map((name) => fitText(name, rowNamesPx, categoryStyle)) : [];
  const rowNamesWidth = Math.max(0, ...rowTexts.map((text) => measureText(text, categoryStyle)));
  // Every row keeps its bar; where rows are too low, only some keep the name.
  const rowStep = Math.ceil((ROW_NAME_MIN * data.length) / chartHeight);

  const columnBand = (width - 2 * SIDE_MARGIN - (columns?.lead ?? 0)) / data.length;
  const valueLabels = !pillMode || (columns && data.length > COLUMN_LABELS_MAX)
    ? []
    : columns
      ? layoutColumnLabels({
          values: data.map((d) => d.value),
          formats: [fmtNumber, fmtCompact],
          band: columnBand,
          columnWidth: Math.min(BAR_SIZE, columnBand * (1 - 2 * CATEGORY_GAP)),
          plotHeight: PLOT_HEIGHT - top - SIDE_MARGIN - columns.height,
          offset: COLUMN_LABEL_OFFSET,
          font: endLabelStyle,
        })
      : data.map((d, i) => (i % rowStep === 0 ? fmtNumber(d.value) : ""));
  const rowLabelsWidth = isHorizontal
    ? Math.max(0, ...valueLabels.map((text) => measureText(text, endLabelStyle)))
    : 0;

  const legendItems = data.map((d, i) => ({
    name: d.label,
    color: colorFor(d, i, tokens),
    value: fmtNumber(d.value),
    suffix: shareable ? fmtShare(d.value / total) : undefined,
    meter: maxValue > 0 ? (Math.max(0, d.value) / maxValue) * 100 : 0,
  }));

  // Lane tracks are a horizontal-bars device (per the design comp); as
  // full-height columns behind vertical bars they overwhelm the plot.
  const lane =
    pillMode && isHorizontal
      ? { fill: tokens.surfaces.surfaceSunken, radius: BAR_RADIUS }
      : undefined;

  return (
    <div className="sigil-root">
      <ChartHeader
        title={title}
        kpi={{ value: fmtCompact(total), caption: "total" }}
      >
        <Toolbar>
          <ToolbarButton icon={<CsvIcon />} label="Copy CSV" onAction={copyCsv} />
          <ToolbarButton icon={<PngIcon />} label="Copy PNG" onAction={copyPng} />
        </Toolbar>
      </ChartHeader>
      <div className="sigil-split">
        <div className="sigil-plot">
          <div className="sigil-canvas" ref={canvasRef}>
            <ResponsiveContainer width="100%" height={chartHeight}>
              <BarChart
                aria-label={chartLabel(
                  title,
                  isHorizontal ? "horizontal bar chart" : "bar chart",
                  countOf(data.length, "bar"),
                )}
                data={data}
                layout={isHorizontal ? "vertical" : "horizontal"}
                margin={{
                  top,
                  right: SIDE_MARGIN + (rowLabelsWidth > 0 ? ROW_LABEL_OFFSET + rowLabelsWidth : 0),
                  bottom: SIDE_MARGIN,
                  left: SIDE_MARGIN + (columns?.lead ?? 0),
                }}
                barCategoryGap={`${CATEGORY_GAP * 100}%`}
              >
                <ActiveBandBridge data={data} onFocus={setFocused} />
                <ActiveDatumProbe into={probe} />
                <CartesianGrid
                  strokeDasharray="2 5"
                  stroke={tokens.chartLines.grid}
                  horizontal={!isHorizontal}
                  vertical={isHorizontal}
                />
                {isHorizontal ? (
                  <>
                    <XAxis
                      type="number"
                      hide={pillMode}
                      domain={pillMode ? [0, "dataMax"] : undefined}
                      tick={tickStyle}
                      axisLine={false}
                      tickLine={false}
                      height={30}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={Math.ceil(rowNamesWidth) + ROW_NAMES_GAP}
                      tick={({ x, y, index }) => (
                        <CategoryTick
                          x={Number(x)}
                          y={Number(y)}
                          text={index % rowStep === 0 ? rowTexts[index] ?? "" : ""}
                          name={nameOf(index)}
                          side="left"
                          style={categoryStyle}
                        />
                      )}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                    />
                  </>
                ) : (
                  <>
                    <XAxis
                      type="category"
                      dataKey="label"
                      tick={({ x, y, index }) => (
                        <CategoryTick
                          x={Number(x)}
                          y={Number(y)}
                          text={columns?.texts[index] ?? ""}
                          name={nameOf(index)}
                          tilt={columns?.tilt}
                          style={categoryStyle}
                        />
                      )}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      height={columns?.height}
                    />
                    <YAxis
                      type="number"
                      hide={pillMode}
                      domain={pillMode ? [0, "dataMax"] : undefined}
                      tick={tickStyle}
                      axisLine={false}
                      tickLine={false}
                      width={VALUE_AXIS_WIDTH}
                    />
                  </>
                )}
                {hasMixedSign && (
                  <ReferenceLine
                    {...(isHorizontal ? { x: 0 } : { y: 0 })}
                    stroke={tokens.chartLines.axis}
                    strokeWidth={1.5}
                  />
                )}
                {referenceMarks(reference, tokens, { swapped: isHorizontal })}
                <Tooltip
                  cursor={false}
                  content={(props) => {
                    const datum = props.payload?.[0]?.payload as
                      | BarDatum
                      | undefined;
                    if (!datum) {
                      return <SigilTooltip active={false} />;
                    }
                    const index = data.findIndex((d) => d === datum);
                    const color = colorFor(datum, Math.max(0, index), tokens);
                    const rows = [
                      {
                        color,
                        name: valueAxisLabel,
                        value: fmtNumber(datum.value),
                      },
                      ...(shareable
                        ? [
                            {
                              color,
                              name: "share",
                              value: fmtShare(datum.value / total),
                            },
                          ]
                        : []),
                    ];
                    return (
                      <SigilTooltip
                        active={props.active}
                        label={datum.label}
                        payload={rows}
                      />
                    );
                  }}
                />
                <Bar
                  dataKey="value"
                  radius={BAR_RADIUS}
                  maxBarSize={BAR_SIZE}
                  minPointSize={3}
                  background={lane}
                  isAnimationActive={false}
                  onClick={(_, i, e) =>
                    openBar ? openBar(i, { x: e.clientX, y: e.clientY }) : toggleMute(i)
                  }
                  style={openBar ? { cursor: "pointer" } : undefined}
                  // Recharts 3 deprecates <Cell>; per-bar fill/opacity render
                  // through a custom shape instead.
                  // Recharts hands the shape its own computed bar geometry and
                  // this spreads it straight back into <Rectangle>. Narrowing
                  // the parameter only moves the cast to the spread.
                  // biome-ignore lint/suspicious/noExplicitAny: spread straight back into Recharts' own component
                  shape={(props: any) => {
                    const i: number =
                      typeof props.index === "number"
                        ? props.index
                        : data.findIndex((d) => d === props.payload);
                    const datum = data[i] ?? (props.payload as BarDatum);
                    return (
                      <Rectangle
                        {...props}
                        fill={colorFor(datum, Math.max(0, i), tokens)}
                        fillOpacity={opacityFor(Math.max(0, i))}
                      />
                    );
                  }}
                >
                  {pillMode && (
                    <LabelList
                      // The index, so that each bar finds the text laid out for it.
                      valueAccessor={(_, index) => valueLabels[index]}
                      position={isHorizontal ? "right" : "top"}
                      offset={isHorizontal ? ROW_LABEL_OFFSET : COLUMN_LABEL_OFFSET}
                      style={endLabelStyle}
                    />
                  )}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {caption && <div className="sigil-caption">{caption}</div>}
        </div>
        <ValueLegend
          items={legendItems}
          focused={focused}
          muted={muted}
          onFocus={setFocused}
          onToggleMute={toggleMute}
        />
      </div>
      {menu.element}
    </div>
  );
}
