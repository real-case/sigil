// Shared SVG text styles + number formatting for chart views.
//
// Three text roles appear inside every plot, per the chart redesign:
//   - tick        numeric axis ticks (mono, tabular)
//   - category    category names along an axis (sans, medium)
//   - axisCap     axis captions like xlabel/ylabel (small caps mono)
// Centralised here so all Recharts views speak the same visual language.

import type { ChartDesignTokens } from "./theme.js";

export function tickTextStyle(tokens: ChartDesignTokens) {
  return {
    fontFamily: tokens.typography.family.mono,
    fontSize: tokens.typography.scale.tick.fontSize,
    fontVariantNumeric: "tabular-nums" as const,
    fill: tokens.texts.muted,
  };
}

export function categoryTextStyle(tokens: ChartDesignTokens) {
  return {
    fontFamily: tokens.typography.family.sans,
    fontSize: 13.5,
    fontWeight: 500,
    fill: tokens.texts.secondary,
  };
}

export function axisCapTextStyle(tokens: ChartDesignTokens) {
  const cap = tokens.typography.scale.axisCap;
  return {
    fontFamily: tokens.typography.family.mono,
    fontSize: cap.fontSize,
    letterSpacing: `${cap.letterSpacing}em`,
    textTransform: "uppercase" as const,
    fill: tokens.texts.muted,
  };
}

/**
 * A halo in the surface colour: it keeps a label legible where it crosses a
 * bar, a line or a band.
 */
export function haloStyle(tokens: ChartDesignTokens) {
  return {
    stroke: tokens.surfaces.surface,
    strokeWidth: 3,
    strokeLinejoin: "round" as const,
    paintOrder: "stroke" as const,
  };
}

// ----- Number formatting -------------------------------------------------
// The only place that formats numbers, always in en-US: one number then reads
// the same in every widget and on every host, whatever the browser's language.
// Raw values still flow into CSV untouched. `locale-rule.test.ts` holds this.

const numberFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
const preciseFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 });
const percentFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const tickCompactFmt = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 3 });
const compactFmt = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 1,
});

export function fmtNumber(n: number): string {
  return Number.isFinite(n) ? numberFmt.format(n) : String(n);
}

/** A value the user gave, as given: up to four decimals. */
export function fmtPrecise(n: number): string {
  return Number.isFinite(n) ? preciseFmt.format(n) : String(n);
}

/** A tick of a value axis: written out up to six digits, then 1.25M. */
export function fmtTick(n: number): string {
  if (n !== 0 && Math.abs(n) < 0.001) return String(Number(n.toPrecision(3)));
  return Math.abs(n) < 1_000_000 ? fmtPrecise(n) : tickCompactFmt.format(n);
}

/** 42.5 → "42.5%", for a value that already is a percentage. */
export function fmtPercent(n: number): string {
  return `${percentFmt.format(n)}%`;
}

export function fmtCompact(n: number): string {
  return Number.isFinite(n) ? compactFmt.format(n) : String(n);
}

/** 0.405 → "40.5%" */
export function fmtShare(fraction: number): string {
  return `${(fraction * 100).toFixed(1)}%`;
}

/** Stat-sized number: full with separators when short, compact when large. */
export function fmtStat(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  return Math.abs(n) >= 10_000
    ? fmtCompact(n)
    : fmtNumber(Math.round(n * 10) / 10);
}
