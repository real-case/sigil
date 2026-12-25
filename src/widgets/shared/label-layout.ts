// Where the labels of a band chart go: category names under the columns and
// values above them. Pure geometry over measured text, so every chart with
// bands follows the same rules and the rules can be tested without a browser.

import { fitText, measureText, type TextFont } from "./fit-text.js";

/** Clear space between two neighbouring labels. */
const GAP = 6;
const LINE_HEIGHT = 1.25;
const TILT = 35;
const TILT_STEEP = 45;
/** Longest tilted name. Past this the names take more height than the bars. */
const MAX_TILTED_PX = 112;
/** The furthest the plot moves right to make room for the first tilted name. */
const MAX_LEAD = 40;
const AXIS_PADDING = 14;

export interface CategoryAxisLayout {
  /** Degrees the names are tilted by; 0 keeps them level. */
  tilt: number;
  /** Every how many categories a name is drawn. */
  step: number;
  /** Height the names take, for the axis. */
  height: number;
  /** Room to add on the left of the plot for the first tilted name. */
  lead: number;
  /** The name to draw for each category; empty where none is drawn. */
  texts: string[];
}

export function layoutCategoryAxis({
  names,
  width,
  left,
  right,
  font,
}: {
  names: readonly string[];
  /** Width of the whole chart. */
  width: number;
  /** Space on each side of the plot: margins and a value axis. */
  left: number;
  right: number;
  font: TextFont;
}): CategoryAxisLayout {
  const line = font.fontSize * LINE_HEIGHT;
  const widths = names.map((name) => measureText(name, font));
  const widest = Math.max(0, ...widths);
  const band = (width - left - right) / Math.max(1, names.length);
  if (widest + GAP <= band) {
    return { tilt: 0, step: 1, height: Math.ceil(line + AXIS_PADDING), lead: 0, texts: [...names] };
  }

  const sin = (deg: number) => Math.sin((deg * Math.PI) / 180);
  const cos = (deg: number) => Math.cos((deg * Math.PI) / 180);
  const tilt = band * sin(TILT) >= line ? TILT : TILT_STEEP;
  // A tilted name ends under its bar and runs down to the left. The first one
  // has the least room there.
  const firstRuns = Math.min(widths[0] ?? 0, MAX_TILTED_PX) * cos(tilt) + line * sin(tilt);
  // Moving the plot right also narrows the bands, hence the division.
  const missing = (firstRuns - left - band / 2) / (1 - 0.5 / Math.max(1, names.length));
  const lead = Math.min(MAX_LEAD, Math.max(0, Math.ceil(missing)));
  const tiltedBand = band - lead / Math.max(1, names.length);
  const step = Math.max(1, Math.ceil(line / (tiltedBand * sin(tilt))));
  const texts = names.map((name, i) => {
    if (i % step !== 0) return "";
    const room = (left + lead + tiltedBand * (i + 0.5) - line * sin(tilt)) / cos(tilt);
    return fitText(name, Math.min(MAX_TILTED_PX, room), font);
  });
  const longest = Math.max(0, ...texts.map((text) => measureText(text, font)));
  return {
    tilt,
    step,
    height: Math.ceil(longest * sin(tilt) + line * cos(tilt) + AXIS_PADDING),
    lead,
    texts,
  };
}

export interface ColumnLabelInput {
  /** Values of the columns, none negative, in order. */
  values: readonly number[];
  /** Ways to write the values, the most exact first. */
  formats: ReadonlyArray<(value: number) => string>;
  band: number;
  columnWidth: number;
  /** Height of the plot, which the largest value fills. */
  plotHeight: number;
  /** Distance from a column to its label. */
  offset: number;
  font: TextFont;
}

/**
 * The label above each column, or an empty string where it would run into a
 * taller column or another label. All values are written the same way: the most
 * exact one that fits every band. When none does, the largest values keep
 * their labels first, since the peaks are what a reader looks for.
 */
export function layoutColumnLabels({
  values,
  formats,
  band,
  columnWidth,
  plotHeight,
  offset,
  font,
}: ColumnLabelInput): string[] {
  let texts: string[] = [];
  for (const format of formats) {
    texts = values.map(format);
    if (texts.every((text) => measureText(text, font) + GAP <= band)) return texts;
  }

  const max = Math.max(0, ...values);
  const topOf = (i: number) => (max > 0 ? (values[i]! / max) * plotHeight : 0);
  const line = font.fontSize * LINE_HEIGHT;
  const kept = new Set<number>();
  const byValue = values.map((_, i) => i).sort((a, b) => values[b]! - values[a]!);
  for (const i of byValue) {
    const half = (measureText(texts[i]!, font) + GAP) / 2;
    const bottom = topOf(i) + offset;
    const hitsColumn = values.some(
      (_, j) => j !== i && Math.abs(j - i) * band < half + columnWidth / 2 && topOf(j) > bottom - offset / 2,
    );
    const hitsLabel = [...kept].some(
      (j) =>
        Math.abs(j - i) * band < half + (measureText(texts[j]!, font) + GAP) / 2 &&
        Math.abs(topOf(j) - topOf(i)) < line,
    );
    if (!hitsColumn && !hitsLabel) kept.add(i);
  }
  return texts.map((text, i) => (kept.has(i) ? text : ""));
}
