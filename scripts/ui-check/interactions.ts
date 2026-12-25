import type { Page } from "playwright";
import type { State } from "./baseline.js";

/**
 * What a still picture of a widget cannot show: each case drives one preset with
 * the keyboard and returns what went wrong, or null. There is no baseline for
 * them; a case is added with the fix it proves.
 */
export interface Interaction {
  name: string;
  state: State;
  run(page: Page): Promise<string | null>;
}

const focusedText = (page: Page) => page.evaluate(() => document.activeElement?.textContent ?? "");

export const INTERACTIONS: Interaction[] = [
  {
    name: "Table sorts and scrolls from the keyboard",
    state: { widget: "table", preset: "table-edge-many-columns", width: 320, theme: "light", host: "none" },
    async run(page) {
      const area = page.getByRole("region");
      if ((await area.count()) !== 1) return "the overflowing area is not a named region";

      await page.getByRole("searchbox").focus();
      await page.keyboard.press("Tab"); // Copy CSV
      await page.keyboard.press("Tab");
      if (!(await area.evaluate((el) => el === document.activeElement))) {
        return `Tab reached "${await focusedText(page)}" instead of the scroll area`;
      }
      await page.keyboard.press("ArrowRight");
      const scrolled = await page
        .waitForFunction(() => (document.activeElement?.scrollLeft ?? 0) > 0, null, { timeout: 2_000 })
        .catch(() => null);
      if (!scrolled) return "the arrow key does not scroll the area";

      await page.keyboard.press("Tab");
      const header = page.getByRole("columnheader").first();
      const label = await focusedText(page);
      if (label !== (await header.textContent())) return `Tab reached "${label}" instead of the first column header`;
      for (const [key, expected] of [["Enter", "ascending"], ["Space", "descending"], ["Enter", "none"]] as const) {
        await page.keyboard.press(key);
        const sort = await header.getAttribute("aria-sort");
        if (sort !== expected) return `aria-sort is "${sort}" after ${key}, expected "${expected}"`;
      }
      return null;
    },
  },
];
