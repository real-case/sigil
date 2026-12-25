import { describe, expect, it } from "vitest";
import { fitText, measureText } from "../widgets/shared/fit-text.js";
import { layoutCategoryAxis, layoutColumnLabels } from "../widgets/shared/label-layout.js";

// Without a canvas every letter counts 0.6 em wide, so 10 px text is 6 px a letter.
const font = { fontFamily: "sans-serif", fontSize: 10 };
const names = (n: number, name: string) => Array.from({ length: n }, () => name);

describe("fitText", () => {
  it("keeps a text that fits, to the pixel", () => {
    expect(fitText("Revenue", 42, font)).toBe("Revenue");
  });

  it("shortens to the longest start that fits with its ellipsis", () => {
    const text = fitText("Щёлковское шоссе", 60, font);
    expect(text).toBe("Щёлковско…");
    expect(measureText(text, font)).toBeLessThanOrEqual(60);
  });

  it("leaves no space or dash before the ellipsis", () => {
    expect(fitText("Mid Market", 30, font)).toBe("Mid…");
    expect(fitText("Retail — North", 54, font)).toBe("Retail…");
  });

  it("gives nothing rather than one or two letters", () => {
    expect(fitText("Revenue", 18, font)).toBe("");
    expect(fitText("Revenue", -5, font)).toBe("");
  });

  it("never splits a character in two", () => {
    for (let px = 0; px < 80; px++) expect(fitText("😀😀😀😀😀😀", px, font)).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
  });
});

describe("layoutCategoryAxis", () => {
  const axis = (list: string[], width: number) => layoutCategoryAxis({ names: list, width, left: 8, right: 8, font });

  it("keeps names level and whole while each fits its band", () => {
    expect(axis(names(6, "Region"), 316)).toMatchObject({ tilt: 0, step: 1, lead: 0, texts: names(6, "Region") });
  });

  it("tilts names that do not fit", () => {
    expect(axis(names(6, "A longer region"), 316)).toMatchObject({ tilt: 35, step: 1 });
  });

  it("skips names once tilted lines would touch", () => {
    const { step, texts } = axis(names(60, "2026-01-01"), 316);
    expect(step).toBeGreaterThan(1);
    expect(texts.filter(Boolean).length).toBeLessThanOrEqual(Math.ceil(60 / step));
  });

  it("moves the plot far enough for a short first name to stay whole", () => {
    expect(axis(names(20, "/path-1"), 316).texts[0]).toBe("/path-1");
  });

  it("starts no tilted name left of the chart", () => {
    for (const width of [288, 448, 736]) {
      const { tilt, lead, texts } = axis(names(8, "Enterprise manufacturing and logistics"), width);
      const band = (width - 16 - lead) / 8;
      const starts = texts.map((t, i) => 8 + lead + band * (i + 0.5) - measureText(t, font) * Math.cos((tilt * Math.PI) / 180));
      expect(Math.min(...starts)).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("layoutColumnLabels", () => {
  const exact = (n: number) => n.toLocaleString("en-US");
  const short = (n: number) => `${Math.round(n / 1000)}K`;
  const labels = (values: number[], band: number) =>
    layoutColumnLabels({ values, formats: [exact, short], band, columnWidth: band * 0.75, plotHeight: 200, offset: 8, font });

  it("writes the exact values when they fit, else all of them short", () => {
    expect(labels([12_000, 9_000], 50)).toEqual(["12,000", "9,000"]);
    expect(labels([12_000, 9_000], 30)).toEqual(["12K", "9K"]);
  });

  it("keeps the peak and drops the label that would run into it", () => {
    expect(labels([10_000, 40_000, 39_000, 1_000], 14)).toEqual(["", "40K", "", ""]);
  });

  it("keeps a label wider than its band beside a gap", () => {
    expect(labels([40_000, 20_000], 20)).toEqual(["40K", "20K"]);
  });

  it("draws nothing over a taller column", () => {
    expect(labels([90_000, 10_000, 90_000], 14)[1]).toBe("");
  });
});
