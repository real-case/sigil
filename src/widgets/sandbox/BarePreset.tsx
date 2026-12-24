import { useEffect } from "react";
import { setForcedTheme, type ThemeName } from "../shared/theme.js";
import { WIDGET_ENTRIES, type WidgetEntry } from "./datasets/index.js";
import type { Dataset } from "./datasets/types.js";

// One preset and nothing around it: no toolbar, no stage, no fixed-width box.
// The page is then what a host's iframe is, so the browser viewport is the
// widget's real width. Opened as `?widget=<key>&dataset=<id>&theme=light|dark`
// and driven by `scripts/ui-check/`.

/** Consecutive animation frames that must look identical before "ready". */
const STABLE_FRAMES = 2;

export interface PresetRequest {
  entry: WidgetEntry;
  dataset: Dataset<never>;
  theme: ThemeName;
}

/**
 * `null` when the URL asks for no preset, so the sandbox opens as usual; an
 * error when it asks for one that does not exist, so a typo cannot pass for an
 * empty widget.
 */
export function parsePresetRequest(search: string): PresetRequest | Error | null {
  const params = new URLSearchParams(search);
  const widget = params.get("widget");
  const datasetId = params.get("dataset");
  if (widget === null && datasetId === null) return null;

  const theme = params.get("theme") ?? "light";
  if (theme !== "light" && theme !== "dark") {
    return new Error(`Unknown theme "${theme}". Expected light or dark.`);
  }
  const entry = WIDGET_ENTRIES.find((e) => e.key === widget);
  if (!entry) return new Error(`Unknown widget "${widget ?? ""}".`);
  const dataset = entry.datasets.find((d) => d.id === datasetId);
  if (!dataset) return new Error(`Unknown dataset "${datasetId ?? ""}" for ${entry.key}.`);
  return { entry, dataset, theme };
}

/**
 * Load every bundled face up front. Browsers fetch a face only once text uses
 * it, and Recharts caches the text widths it measures, so a late face would
 * leave ticks laid out for the fallback font on some runs and not on others.
 */
export async function loadFonts(): Promise<void> {
  await Promise.all([...document.fonts].map((face) => face.load()));
}

/** Resolves once fonts are in and the layout has stopped changing. */
function whenSettled(onSettled: () => void): () => void {
  let frame = 0;
  let stable = 0;
  let previous = "";
  const tick = () => {
    const root = document.getElementById("root");
    const snapshot = `${root?.scrollHeight}|${root?.innerHTML}`;
    const idle =
      document.fonts.status === "loaded" &&
      document.getAnimations().every((a) => a.playState !== "running");
    stable = idle && snapshot === previous ? stable + 1 : 0;
    previous = snapshot;
    if (stable >= STABLE_FRAMES) onSettled();
    else frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}

export function BarePreset({ request }: { request: PresetRequest }) {
  const { entry, dataset, theme } = request;

  useEffect(() => {
    setForcedTheme(theme);
    document.documentElement.dataset["sigilTheme"] = theme;
    return whenSettled(() => {
      document.documentElement.dataset["ready"] = "true";
    });
  }, [theme]);

  const View = entry.View;
  return <View payload={dataset.payload} />;
}
