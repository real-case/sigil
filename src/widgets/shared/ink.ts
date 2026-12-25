import { contrastRatio, mixOklab } from "./color-audit.js";

// Text on a coloured mark. Pure black and white, because no colour fails both:
// the better of the two is never under 4.58:1. A softened black loses that.

export const INK = { dark: "#000000", light: "#FFFFFF" } as const;

/** WCAG AA for normal-size text. */
const MIN_CONTRAST = 4.5;

/** A payload may name a colour the parser does not know (`tomato`, `hsl(…)`); the canvas does. */
function toKnownColor(css: string): string {
  const ctx = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  if (!ctx) return css;
  ctx.fillStyle = css;
  return String(ctx.fillStyle);
}

/**
 * The ink for a label on `fill`: white while it is readable, else black.
 * `whiteShare` is how much white the mark mixes into the fill (0 to 1).
 */
export function inkOn(fill: string, whiteShare = 0): string {
  const passes = (color: string) =>
    contrastRatio(mixOklab(color, INK.light, whiteShare), INK.light) >= MIN_CONTRAST;
  try {
    return passes(fill) ? INK.light : INK.dark;
  } catch {
    try {
      return passes(toKnownColor(fill)) ? INK.light : INK.dark;
    } catch {
      return INK.light;
    }
  }
}
