import { expect, test } from "@playwright/test";

const pages = [
  ["/progress", "Progress"], ["/planner", "Weekly Plan"], ["/finance", "Finance"],
  ["/athletics", "Athletics"], ["/cooking", "Cooking"], ["/chinese", "Chinese"],
  ["/journal", "Library"], ["/settings", "Settings"], ["/progress/activity", "Activity history"],
] as const;

for (const width of [1440, 390]) {
  test(`main page titles share the same type and spacing at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    let reference: object | undefined;
    for (const [path, name] of pages) {
      await page.goto(path);
      const heading = page.getByRole("heading", { name, exact: true, level: 1 });
      await expect(heading).toBeVisible();
      const style = await heading.evaluate(element => {
        const { fontFamily, fontSize, fontWeight, letterSpacing, lineHeight, marginTop } = getComputedStyle(element);
        return { fontFamily, fontSize, fontWeight, letterSpacing, lineHeight, marginTop };
      });
      expect(style.fontFamily).toMatch(/^"Geist Pixel"/);
      reference ??= style;
      expect(style, name).toEqual(reference);
    }
  });
}

test("everyday headings and inputs use Geist without replacing Home's signature fonts", async ({ page }) => {
  await page.goto("/finance");
  await expect(page.getByRole("heading", { name: "Transactions", exact: true })).toHaveCSS("font-family", /^Geist,/);
  await page.getByRole("button", { name: "Budget" }).click();
  await expect(page.getByRole("heading", { name: "Budget", exact: true })).toHaveCSS("font-family", /^Geist,/);
  await page.goto("/progress");
  await expect(page.getByRole("searchbox", { name: "Find a habit" })).toHaveCSS("font-family", /^Geist,/);
  await page.getByRole("button", { name: "Analytics", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Week by week" })).toHaveCSS("font-family", /^Geist,/);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Momentum", exact: true })).toHaveCSS("font-family", /^"Geist Pixel"/);
  await expect(page.locator(".daily-quote blockquote")).toHaveCSS("font-family", /^"Cormorant Garamond"/);
});
