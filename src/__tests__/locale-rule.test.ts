// Numbers and dates read the same on every host, so no widget may ask the
// browser for its language. `npm run test:ui` compares what is on screen; this
// also covers what only shows on hover.

import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WIDGETS_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "widgets");
const sources = readdirSync(WIDGETS_DIR, { recursive: true, encoding: "utf8" })
  .filter((f) => /\.tsx?$/.test(f) && !/^sandbox|\.stories\./.test(f))
  .map((file) => ({ file, code: readFileSync(join(WIDGETS_DIR, file), "utf8") }));

const filesWith = (pattern: RegExp) => sources.filter(({ code }) => pattern.test(code)).map(({ file }) => file);

describe("locale rule", () => {
  it("formats numbers in one module only", () => {
    expect(filesWith(/Intl\.NumberFormat/)).toEqual([join("shared", "chart-text.ts")]);
  });

  it("never formats with the browser's own locale", () => {
    expect(filesWith(/toLocale(Date|Time)?String\(|Intl\.\w+\(\s*(undefined|\))/)).toEqual([]);
  });
});
