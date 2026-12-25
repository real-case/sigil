// Text fitted to pixels. A character count is a poor stand-in for width: "WWW"
// is three times as wide as "iii", and capitals and Cyrillic run wider than
// lowercase Latin. So labels are measured in the font they are drawn in.

import { useEffect, useReducer } from "react";

export interface TextFont {
  fontFamily: string;
  fontSize: number;
  fontWeight?: number;
  /** As in CSS: "0.05em". */
  letterSpacing?: string;
  textTransform?: string;
}

/** A shorter stem tells a reader nothing, so the label is left out instead. */
const MIN_STEM_CHARS = 3;
/** Average advance per em, for the server renderer, which has no canvas. */
const FALLBACK_ADVANCE = 0.6;

let context: CanvasRenderingContext2D | null | undefined;

export function measureText(text: string, font: TextFont): number {
  const shown = font.textTransform === "uppercase" ? text.toUpperCase() : text;
  return advance(shown, font) + shown.length * Number.parseFloat(font.letterSpacing ?? "0") * font.fontSize;
}

function advance(text: string, font: TextFont): number {
  if (context === undefined) {
    context = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  }
  if (!context) return text.length * font.fontSize * FALLBACK_ADVANCE;
  context.font = `${font.fontWeight ?? 400} ${font.fontSize}px ${font.fontFamily}`;
  return context.measureText(text).width;
}

/**
 * The text if it fits, else the longest start of it that fits with an ellipsis,
 * else an empty string: the caller then leaves the label out. Whoever draws a
 * shortened label also gives its full form, in a title or an accessible name.
 */
export function fitText(text: string, availablePx: number, font: TextFont): string {
  if (measureText(text, font) <= availablePx) return text;
  // By code point, so that no surrogate pair is split.
  const chars = Array.from(text);
  const shortened = (n: number) => `${chars.slice(0, n).join("").replace(/[\s—–,&-]+$/, "")}…`;
  let fits = 0;
  let tooLong = chars.length;
  while (tooLong - fits > 1) {
    const n = (fits + tooLong) >> 1;
    if (measureText(shortened(n), font) <= availablePx) fits = n;
    else tooLong = n;
  }
  return fits >= MIN_STEM_CHARS ? shortened(fits) : "";
}

/**
 * Renders again once a web font has loaded: until then the canvas measures the
 * fallback font. Call it in every view that measures text.
 */
export function useFontLoads(): void {
  const [, rerender] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const { fonts } = document;
    if (!fonts) return;
    fonts.addEventListener("loadingdone", rerender);
    // A font that finished between the first render and this effect.
    rerender();
    return () => fonts.removeEventListener("loadingdone", rerender);
  }, []);
}
