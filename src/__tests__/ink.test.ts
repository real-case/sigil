import { describe, expect, it } from "vitest";
import { contrastRatio, mixOklab } from "../widgets/shared/color-audit.js";
import { INK, inkOn } from "../widgets/shared/ink.js";
import { dark, light } from "../widgets/shared/theme.js";

describe("inkOn", () => {
  it.each([["light", light], ["dark", dark]] as const)("reads on every %s series colour and its tints", (_, tokens) => {
    for (const color of tokens.series) {
      for (const share of [0, 0.1, 0.2, 0.32]) {
        const painted = mixOklab(color, INK.light, share);
        expect(contrastRatio(inkOn(color, share), painted), `${color} + ${share} white`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("keeps white where white is readable", () => {
    expect(inkOn("#00488A")).toBe(INK.light);
    expect(inkOn("#FFD166")).toBe(INK.dark);
  });

  it("falls back to white for a colour nothing here can read", () => {
    expect(inkOn("not a colour")).toBe(INK.light);
  });
});
