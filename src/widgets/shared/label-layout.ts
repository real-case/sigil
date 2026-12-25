// Where the labels of a band chart go: category names under the columns and
// values above them. Pure geometry over measured text, so every chart with
// bands follows the same rules and the rules can be tested without a browser.

import { fitText, measureText, type TextFont } from "./fit-text.js";

/** Clear space between two neighbouring labels. */
const GAP = 6;
const LINE_HEIGHT = 1.15;
const TILT = 35;
const TILT_STEEP = 45;
/** Longest tilted name. Past this the names take more height than the bars. */
const MAX_TILTED_PX = 112;
/** The furthest the plot moves right to make room for the first tilted name. */
const MAX_LEAD = 40;
const AXIS_PADDING = 14;
/** The most a matrix gives up for the tilted header of its last column. */
const MAX_OVERHANG_SHARE = 0.25;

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

export interface TopHeaderLayout {
  /** Degrees the headers are tilted by; 0 keeps them level. */
  tilt: number;
  /** Height the headers take above the columns. */
  height: number;
  /** Room to leave right of the columns for the last tilted header. */
  overhang: number;
  /** The header to draw for each column; empty where none is drawn. */
  texts: string[];
}

const HEADER_PADDING = 12;

/** Headers above the columns of a matrix. Tilted ones run up and to the right. */
export function layoutTopHeaders({
  names,
  width,
  minBand = 0,
  font,
}: {
  names: readonly string[];
  /** Width the columns may take, with whatever the headers overhang. */
  width: number;
  /** Columns are never narrower than this, even if the matrix then scrolls. */
  minBand?: number;
  font: TextFont;
}): TopHeaderLayout {
  const line = font.fontSize * LINE_HEIGHT;
  const count = Math.max(1, names.length);
  const widths = names.map((name) => measureText(name, font));
  if (Math.max(0, ...widths) + GAP <= Math.max(minBand, width / count)) {
    return { tilt: 0, height: Math.ceil(line + HEADER_PADDING), overhang: 0, texts: [...names] };
  }
  const diagonal = Math.SQRT1_2;
  const runs = (w: number) => Math.min(w, MAX_TILTED_PX) * diagonal + line * diagonal;
  // How far each header would run past the last column, at the widest columns.
  const past = (band: number) => Math.max(0, ...widths.map((w, i) => runs(w) - (count - i - 0.5) * band));
  const overhang = Math.ceil(Math.min(MAX_OVERHANG_SHARE * width, past(Math.max(minBand, width / count) * (1 - MAX_OVERHANG_SHARE))));
  const band = Math.max(minBand, (width - overhang) / count);
  const step = Math.max(1, Math.ceil(line / (band * diagonal)));
  const texts = names.map((name, i) => {
    if (i % step !== 0) return "";
    const room = ((count - i - 0.5) * band + overhang) / diagonal - line;
    return fitText(name, Math.min(MAX_TILTED_PX, room), font);
  });
  const longest = Math.max(0, ...texts.map((text) => measureText(text, font)));
  return { tilt: 45, height: Math.ceil((longest + line) * diagonal + HEADER_PADDING), overhang, texts };
}

/** A row lower than this has no room for its name. */
const ROW_MIN = 17;
const MAX_ROW_NAME_PX = 168;
/** The names of the rows never take more of the chart than this. */
const MAX_ROW_NAME_SHARE = 0.42;
export const ROW_NAME_GAP = 10;

export interface RowAxisLayout {
  /** Every how many rows a name is drawn. */
  step: number;
  /** Width the names take, for the axis. */
  width: number;
  /** The name to draw for each row; empty where none is drawn. */
  texts: string[];
}

export function layoutRowAxis({
  names,
  width,
  height,
  font,
}: {
  names: readonly string[];
  /** Width of the whole chart. */
  width: number;
  /** Height of the plot, which the rows share. */
  height: number;
  font: TextFont;
}): RowAxisLayout {
  const step = Math.max(1, Math.ceil((ROW_MIN * names.length) / height));
  const room = Math.min(MAX_ROW_NAME_PX, width * MAX_ROW_NAME_SHARE);
  const texts = names.map((name, i) => (i % step === 0 ? fitText(name, room, font) : ""));
  const longest = Math.max(0, ...texts.map((text) => measureText(text, font)));
  return { step, width: Math.ceil(longest) + ROW_NAME_GAP, texts };
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const touch = (a: Box, b: Box, gap: number) =>
  a.left < b.right + gap && b.left < a.right + gap && a.top < b.bottom && b.top < a.bottom;

/**
 * Which labels to keep so that none runs into another or over a mark. The
 * first in `order` win; a label may touch its own mark, the one of its index.
 */
export function keepClear(labels: readonly Box[], marks: readonly Box[], order: readonly number[]): Set<number> {
  const kept = new Set<number>();
  for (const i of order) {
    const box = labels[i]!;
    const blocked =
      marks.some((mark, j) => j !== i && touch(box, mark, GAP / 2)) ||
      [...kept].some((j) => touch(box, labels[j]!, GAP));
    if (!blocked) kept.add(i);
  }
  return kept;
}

/**
 * All values written the same way, the most exact one that fits every band, and
 * whether it does fit.
 */
export function writeValues<T>(
  values: readonly T[],
  formats: ReadonlyArray<(value: T) => string>,
  band: number,
  font: TextFont,
): { texts: string[]; fits: boolean } {
  let texts: string[] = [];
  for (const format of formats) {
    texts = values.map(format);
    if (texts.every((text) => measureText(text, font) + GAP <= band)) return { texts, fits: true };
  }
  return { texts, fits: false };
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
 * taller column or another label. The largest values keep their labels first,
 * since the peaks are what a reader looks for.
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
  const { texts, fits } = writeValues(values, formats, band, font);
  if (fits) return texts;

  const max = Math.max(0, ...values);
  const topOf = (value: number) => (max > 0 ? plotHeight * (1 - value / max) : plotHeight);
  const columns = values.map((value, i) => ({
    left: i * band - columnWidth / 2,
    right: i * band + columnWidth / 2,
    top: topOf(value),
    bottom: plotHeight,
  }));
  const labels = values.map((value, i) => {
    const half = measureText(texts[i]!, font) / 2;
    // The text stands on a baseline; the leading below it is empty.
    const bottom = topOf(value) - offset;
    return { left: i * band - half, right: i * band + half, top: bottom - font.fontSize, bottom };
  });
  const order = values.map((_, i) => i).sort((a, b) => values[b]! - values[a]!);
  const kept = keepClear(labels, columns, order);
  return texts.map((text, i) => (kept.has(i) ? text : ""));
}

export interface PlacedLabel {
  text: string;
  left: number;
  row: number;
}

/**
 * Labels that each belong to a point along x, packed into a few rows. A label
 * starts at its point, or earlier when it would leave the plot, and is
 * shortened when no row has room for all of it. Points come in order.
 */
export function packRows(
  points: ReadonlyArray<{ x: number; name: string }>,
  rows: number,
  right: number,
  font: TextFont,
): PlacedLabel[] {
  const ends = Array.from({ length: rows }, () => Number.NEGATIVE_INFINITY);
  return points.map(({ x, name }) => {
    const width = measureText(name, font);
    const start = Math.min(x, right - width);
    const free = ends.findIndex((end) => end + GAP <= start);
    const row = free >= 0 ? free : ends.indexOf(Math.min(...ends));
    const left = free >= 0 ? start : Math.max(start, ends[row]! + GAP);
    const text = fitText(name, right - left, font);
    if (text) ends[row] = left + measureText(text, font);
    return { text, left, row };
  });
}
