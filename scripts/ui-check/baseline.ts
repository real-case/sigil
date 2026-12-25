import type { HostMode } from "../../src/widgets/sandbox/fake-host.js";
import type { Finding } from "./detectors.js";

/**
 * The baseline is the list of defects already known. It lets the check fail on
 * a new one today, while the known ones wait for their fix, and it only shrinks:
 * a fix removes its entries in the same pull request.
 */
export interface State {
  widget: string;
  preset: string;
  width: number;
  theme: string;
  /** How the simulated host treats follow-up questions. */
  host: HostMode;
}

export interface BaselineEntry extends State {
  rule: string;
  element: string;
  count: number;
}

export interface Comparison {
  /** Not in the baseline, or more often than it says: a regression. */
  added: BaselineEntry[];
  /** In the baseline and gone: the fix has to drop the entry. */
  stale: BaselineEntry[];
  /** Still there, less often. Reported, never a failure. */
  fewer: BaselineEntry[];
}

const keyOf = (e: BaselineEntry): string =>
  JSON.stringify([e.widget, e.preset, e.width, e.theme, e.host, e.rule, e.element]);

export function toEntries(state: State, findings: readonly Finding[]): BaselineEntry[] {
  const counts = new Map<string, BaselineEntry>();
  for (const { rule, element } of findings) {
    const entry = { ...state, rule, element, count: 1 };
    const known = counts.get(keyOf(entry));
    if (known) known.count += 1;
    else counts.set(keyOf(entry), entry);
  }
  return [...counts.values()];
}

export function compare(
  baseline: readonly BaselineEntry[],
  current: readonly BaselineEntry[],
): Comparison {
  const known = new Map(baseline.map((e) => [keyOf(e), e.count]));
  const seen = new Set(current.map(keyOf));
  return {
    added: current.filter((e) => e.count > (known.get(keyOf(e)) ?? 0)),
    stale: baseline.filter((e) => !seen.has(keyOf(e))),
    fewer: current.filter((e) => e.count < (known.get(keyOf(e)) ?? 0)),
  };
}

/** One entry per line, in a fixed order, so a diff reads as added and removed defects. */
export function serialize(entries: readonly BaselineEntry[]): string {
  const lines = entries
    .map((e) => ({ line: JSON.stringify(e), key: keyOf(e) }))
    .sort((a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0))
    .map(({ line }) => `  ${line}`);
  return lines.length > 0 ? `[\n${lines.join(",\n")}\n]\n` : "[]\n";
}
