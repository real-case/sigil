import { getNiceTickValues } from "recharts";
import type { ReferenceMark } from "../../shared/payloads.js";
import { fmtTick } from "./chart-text.js";
import { measureText, type TextFont } from "./fit-text.js";

/** Recharts' own default, so that the ticks measured are the ticks drawn. */
const TICK_COUNT = 5;
const TICK_GAP = 14;
const CAPTION_WIDTH = 16;

/**
 * Width of a value axis on the left, from the ticks Recharts will draw for
 * these values. Its own `width="auto"` measures them only after a first render
 * and does not settle when several charts share a page.
 */
export function valueAxisWidth(
  values: readonly number[],
  { reference, font, caption }: { reference?: readonly ReferenceMark[]; font: TextFont; caption: boolean },
): number {
  let lo = 0;
  let hi = 0;
  const marks = (reference ?? []).flatMap((m) => (m.axis === "y" ? [m.value, m.from, m.to] : []));
  for (const v of [...values, ...marks]) {
    if (typeof v !== "number" || !Number.isFinite(v)) continue;
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
  }
  const ticks = lo === hi ? [0] : getNiceTickValues([lo, hi], TICK_COUNT, true);
  const widest = Math.max(...ticks.map((t) => measureText(fmtTick(t), font)));
  return Math.ceil(widest) + TICK_GAP + (caption ? CAPTION_WIDTH : 0);
}
