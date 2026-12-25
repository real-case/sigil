import { describe, expect, it } from "vitest";
import { columnsFor, neededWidth, type CardMetrics } from "../widgets/stat-panel/card-columns.js";

// Without a canvas every letter counts 0.6 em wide.
const font = (fontSize: number) => ({ fontFamily: "monospace", fontSize });
const metrics: CardMetrics = {
  valueFont: font(20),
  labelFont: font(10),
  badgeFont: font(10),
  cardInset: 36,
  badgeInset: 16,
  headGap: 8,
  gridGap: 12,
};

describe("stat card columns", () => {
  it("needs room for the whole value", () => {
    expect(neededWidth({ label: "ARR", value: "$12,840,500" }, metrics)).toBe(11 * 12 + 36);
  });

  it("needs room for the badge beside the longest word of the label", () => {
    expect(neededWidth({ label: "Quarterly revenue", value: 1, badge: "On track" }, metrics)).toBe(9 * 6 + 8 + 8 * 6 + 16 + 36);
  });

  it("keeps the columns asked for while every card fits", () => {
    expect(columnsFor(3, 736, 168, 12)).toBe(3);
    expect(columnsFor(2, 2 * 168 + 12, 168, 12)).toBe(2);
  });

  it("drops to fewer columns when a value would not fit, and never below one", () => {
    expect(columnsFor(2, 2 * 168 + 11, 168, 12)).toBe(1);
    expect(columnsFor(3, 288, 130, 12)).toBe(2);
    expect(columnsFor(3, 0, 168, 12)).toBe(1);
  });
});
