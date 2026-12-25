import { describe, expect, it } from "vitest";
import { fmtTick } from "../widgets/shared/chart-text.js";
import { fitText, measureText } from "../widgets/shared/fit-text.js";
import { keepClear, layoutCategoryAxis, layoutColumnLabels, layoutRowAxis, layoutTopHeaders, packRows } from "../widgets/shared/label-layout.js";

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

describe("layoutRowAxis", () => {
  it("names every row while there is height for it, then every second one", () => {
    expect(layoutRowAxis({ names: names(10, "Region"), width: 400, height: 200, font }).step).toBe(1);
    const { step, texts } = layoutRowAxis({ names: names(20, "Region"), width: 400, height: 200, font });
    expect(step).toBe(2);
    expect(texts.slice(0, 3)).toEqual(["Region", "", "Region"]);
  });

  it("leaves more than half of a narrow chart to the bars", () => {
    expect(layoutRowAxis({ names: names(3, "A very long name of a region"), width: 200, height: 200, font }).width).toBeLessThan(100);
  });
});

describe("keepClear", () => {
  const box = (left: number) => ({ left, right: left + 20, top: 0, bottom: 10 });

  it("lets the first in order win, and spares a label its own mark", () => {
    expect([...keepClear([box(0), box(10), box(40)], [box(0)], [1, 0, 2])]).toEqual([0, 2]);
    expect([...keepClear([box(0), box(10), box(40)], [], [1, 0, 2])]).toEqual([1, 2]);
  });
});

describe("packRows", () => {
  it("puts neighbouring labels in different rows", () => {
    const placed = packRows([{ x: 0, name: "Pricing change" }, { x: 30, name: "Campaign" }], 2, 300, font);
    expect(placed.map((l) => l.row)).toEqual([0, 1]);
    expect(placed.map((l) => l.left)).toEqual([0, 30]);
  });

  it("keeps a label at the right edge inside the plot", () => {
    const [label] = packRows([{ x: 290, name: "Launch" }], 2, 300, font);
    expect(label).toEqual({ text: "Launch", left: 264, row: 0 });
  });

  it("shortens or drops what has no room, and never overlaps", () => {
    const points = Array.from({ length: 8 }, (_, i) => ({ x: i * 20, name: "Marketing campaign" }));
    const placed = packRows(points, 2, 160, font).filter((l) => l.text);
    for (const row of [0, 1]) {
      const inRow = placed.filter((l) => l.row === row);
      inRow.slice(1).forEach((l, i) => {
        expect(l.left).toBeGreaterThanOrEqual(inRow[i]!.left + measureText(inRow[i]!.text, font));
      });
    }
  });
});

describe("fmtTick", () => {
  it("never writes two ticks of one axis the same way", () => {
    const ticks = [0.00005, 0.0001, 0.25, 0.5, 15_000, 999_999, 1_125_000, 1_250_000];
    expect(ticks.map(fmtTick)).toEqual(["0.00005", "0.0001", "0.25", "0.5", "15,000", "999,999", "1.125M", "1.25M"]);
  });
});

describe("layoutTopHeaders", () => {
  const headers = (list: string[], width: number, minBand = 0) => layoutTopHeaders({ names: list, width, minBand, font });

  it("keeps headers level while each fits its column, or the least width of one", () => {
    expect(headers(names(5, "Q1"), 100)).toMatchObject({ tilt: 0, overhang: 0, texts: names(5, "Q1") });
    expect(headers(names(20, "Q1"), 100, 40).tilt).toBe(0);
  });

  it("thins tilted headers out instead of printing them over each other", () => {
    const { tilt, texts } = headers(names(24, "12:00"), 220);
    expect(tilt).toBe(45);
    const drawn = texts.flatMap((t, i) => (t ? [i] : []));
    expect(drawn.length).toBeGreaterThan(4);
    expect(drawn.length).toBeLessThan(24);
  });

  it("runs no header past the room left for it", () => {
    for (const width of [150, 300, 600]) {
      const { texts, overhang } = headers(names(6, "partner-integration-production"), width);
      const band = (width - overhang) / 6;
      texts.forEach((t, i) => {
        if (t) expect(band * (i + 0.5) + measureText(t, font) * Math.SQRT1_2).toBeLessThanOrEqual(width);
      });
    }
  });
});

describe("measureText", () => {
  it("counts what CSS adds: capitals and letter spacing", () => {
    expect(measureText("abc", { ...font, letterSpacing: "0.1em" })).toBeCloseTo(21);
    expect(measureText("ß", { ...font, textTransform: "uppercase" })).toBeCloseTo(12);
  });
});
