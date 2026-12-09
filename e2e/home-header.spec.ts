import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-09-30T13:32:00-04:00") });
});

for (const width of [1440, 1100, 768, 390, 320]) {
  test(`Home header fits at ${width}px, including September`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const heading = page.getByRole("heading", { name: "Momentum", exact: true, level: 1 });
    await expect(heading).toBeVisible();
    await expect(page.locator(".home-date-stamp")).toHaveText("Sep 30");
    await expect(page.getByRole("region", { name: "Today's date" })).toContainText("Today / Wednesday");
    await page.evaluate(() => document.fonts.ready);
    const date = (await page.locator(".living-home-date-copy").boundingBox())!;
    const wordmark = (await heading.boundingBox())!;
    const identity = (await page.locator(".home-identity").boundingBox())!;
    const clock = (await page.locator(".living-home-time").boundingBox())!;
    const xp = (await page.locator(".instrument-xp").boundingBox())!;
    expect(date.x + date.width).toBeLessThanOrEqual(clock.x);
    expect(wordmark.x + wordmark.width).toBeLessThanOrEqual(identity.x + identity.width + 1);
    if (width > 600) expect(identity.x).toBeGreaterThan(date.x + date.width);
    expect(xp.y).toBeGreaterThanOrEqual(Math.max(date.y + date.height, clock.y + clock.height, identity.y + identity.height));
    expect(xp.height).toBeLessThan(145);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(page.locator(".pixel-terminal-clock")).toHaveAttribute("aria-label", "Current time 01:32 PM");
    if (width > 1000) {
      const reflection = (await page.getByRole("region", { name: "Daily reflection" }).boundingBox())!;
      expect(reflection.x).toBeGreaterThan(xp.x + xp.width);
    }
  });
}

test("the restored date treatment reads Today / Monday and Dec 7", async ({ page }) => {
  await page.clock.setSystemTime(new Date("2026-12-07T13:32:00-05:00"));
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Today's date" })).toContainText("Today / Monday");
  await expect(page.locator(".home-date-stamp")).toHaveText("Dec 7");
  await expect(page.locator(".home-identity")).toContainText("Momentum");
  await expect(page.locator(".home-wordmark-rail")).toBeVisible();
  await expect(page.locator(".instrument-xp-center .momentum-mark")).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
  await page.locator(".home-masthead").screenshot({ path: "/tmp/momentum-home-lockup.png" });
});

test("both reflections retain independent saves after reload", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /^Save quote by/ }).click();
  await expect(page.getByRole("button", { name: /^Remove quote by/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /^Save Chinese idiom/ }).click();
  await expect(page.getByRole("button", { name: /^Remove Chinese idiom/ })).toHaveAttribute("aria-pressed", "true");
  await page.reload();
  await expect(page.locator(".daily-quote-save[aria-pressed=true]")).toHaveCount(2);
  await page.getByRole("button", { name: /^Remove quote by/ }).click();
  await expect(page.getByRole("button", { name: /^Save quote by/ })).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("button", { name: /^Remove Chinese idiom/ })).toHaveAttribute("aria-pressed", "true");
});

test("progression details still open and compact tasks remain two columns", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".instrument-xp-segments .is-filled")).toHaveCount(0);
  const xpButton = page.getByRole("button", { name: /Open progression details/ });
  await xpButton.focus();
  await expect(xpButton).toBeFocused();
  await xpButton.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  const input = page.getByRole("textbox", { name: "Add a task for today" });
  for (let index = 0; index < 10; index++) {
    await input.fill(`Header check ${index}`);
    await input.press("Enter");
    await expect(page.getByRole("button", { name: `Complete Header check ${index}`, exact: true })).toBeVisible();
  }
  const layout = await page.locator(".home-todo-today-list").evaluate((element) => {
    const style = getComputedStyle(element);
    return { columns: style.gridTemplateColumns.split(" ").length, maxHeight: style.maxHeight };
  });
  expect(layout).toEqual({ columns: 2, maxHeight: "318px" });
});

test("clock respects reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".pixel-terminal-minute")).toHaveCSS("animation-name", "none");
});
