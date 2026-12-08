import { expect, test } from "@playwright/test";

test("main section buttons use one glass design while retaining each pillar accent", async ({ page }) => {
  let reference: object | undefined;
  const selectedSurfaces = new Set<string>();
  for (const [route, navName] of [
    ["/finance", "Finance sections"], ["/progress", "Progress views"], ["/athletics", "Athletics sections"],
    ["/chinese", "Chinese sections"], ["/cooking", "Cooking sections"], ["/journal", "Library sections"],
    ["/pomodoro", "Timer mode"],
  ]) {
    await page.goto(route);
    const nav = page.getByRole("navigation", { name: navName });
    await expect(nav).toBeVisible();
    await expect(nav.getByRole("button", { pressed: true })).toHaveCount(1);
    const inactive = nav.getByRole("button", { pressed: false }).first();
    const style = await inactive.evaluate(element => {
      const { borderRadius, fontFamily, fontSize, minHeight, letterSpacing, backgroundColor } = getComputedStyle(element);
      return { borderRadius, fontFamily, fontSize, minHeight, letterSpacing, backgroundColor };
    });
    reference ??= style;
    expect(style, route).toEqual(reference);
    const selected = nav.getByRole("button", { pressed: true });
    selectedSurfaces.add(await selected.evaluate(element => getComputedStyle(element).backgroundColor));
  }
  expect(selectedSurfaces.size).toBeGreaterThan(2);
});

test("Progress tabs and actions stay usable on a phone without restyling heatmap cells", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/progress");
  const habits = page.getByRole("button", { name: "Habits", exact: true });
  await habits.focus();
  await habits.press("Tab");
  const analytics = page.getByRole("button", { name: "Analytics", exact: true });
  await expect(analytics).toBeFocused();
  await expect(analytics).toHaveCSS("outline-style", "solid");
  await expect(analytics).toHaveCSS("min-height", "44px");
  await analytics.press("Enter");
  await expect(analytics).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "+ New habit" }).click();
  await page.getByLabel("Habit name").fill("Read");
  await page.getByRole("button", { name: "Save habit" }).click();
  const cell = page.locator(".atlas-calendar-week button").last();
  await expect(cell).toHaveCSS("width", "16px");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
