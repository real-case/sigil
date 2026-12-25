import { describe, expect, it } from "vitest";
import {
  compare,
  serialize,
  toEntries,
  type BaselineEntry,
} from "../../scripts/ui-check/baseline.js";

const state = { widget: "table", preset: "table-large", width: 320, theme: "light", host: "none" as const };
const entry = (over: Partial<BaselineEntry> = {}): BaselineEntry => ({
  ...state,
  rule: "overlap",
  element: ".sigil-title",
  count: 2,
  ...over,
});

describe("UI check baseline", () => {
  it("counts repeated findings and leaves what was seen out of the entry", () => {
    const finding = { rule: "overlap", element: ".sigil-title", detail: "12 px" } as const;
    expect(toEntries(state, [finding, { ...finding, detail: "14 px" }])).toEqual([entry()]);
  });

  it("accepts an unchanged run", () => {
    expect(compare([entry()], [entry()])).toEqual({ added: [], stale: [], fewer: [] });
  });

  it("flags a finding the baseline does not have", () => {
    const dark = entry({ theme: "dark" });
    expect(compare([entry()], [entry(), dark]).added).toEqual([dark]);
  });

  it("flags a known finding that occurs more often", () => {
    expect(compare([entry()], [entry({ count: 3 })]).added).toEqual([entry({ count: 3 })]);
  });

  it("flags an entry that no longer occurs", () => {
    expect(compare([entry()], []).stale).toEqual([entry()]);
  });

  it("only mentions a finding that occurs less often", () => {
    const one = entry({ count: 1 });
    expect(compare([entry()], [one])).toEqual({ added: [], stale: [], fewer: [one] });
  });

  it("serialises the same entries the same way in any order", () => {
    const wide = entry({ width: 768 });
    expect(serialize([wide, entry()])).toBe(serialize([entry(), wide]));
    expect(JSON.parse(serialize([wide, entry()]))).toHaveLength(2);
  });
});
