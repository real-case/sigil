import type { StatItem } from "../../shared/payloads.js";
import { fmtPrecise } from "../shared/chart-text.js";
import { measureText, type TextFont } from "../shared/fit-text.js";

export function formatValue(value: string | number): string {
  return typeof value === "number" ? fmtPrecise(value) : value;
}

export interface CardMetrics {
  valueFont: TextFont;
  labelFont: TextFont;
  badgeFont: TextFont;
  /** Border and padding of a card, both sides together. */
  cardInset: number;
  /** The same for the badge. */
  badgeInset: number;
  /** Space between a label and its badge. */
  headGap: number;
  gridGap: number;
}

/** The narrowest card that shows the value and the badge whole; the rest wraps. */
export function neededWidth(item: StatItem, m: CardMetrics): number {
  const word = Math.max(0, ...item.label.split(/\s+/).map((w) => measureText(w, m.labelFont)));
  const badge = item.badge ? m.headGap + measureText(item.badge, m.badgeFont) + m.badgeInset : 0;
  return Math.ceil(Math.max(measureText(formatValue(item.value), m.valueFont), word + badge) + m.cardInset);
}

/** As many columns as asked for, or fewer when a card would not hold its value. */
export function columnsFor(wanted: number, width: number, needed: number, gap: number): number {
  return Math.max(1, Math.min(wanted, Math.floor((width + gap) / (needed + gap))));
}
