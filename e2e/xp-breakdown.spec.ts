import { expect, test } from "@playwright/test";

test("Home XP breakdown preserves history filtering and keyboard navigation", async ({ page }) => {
  await page.goto("/");
  const entry = page.getByRole("textbox", { name: "Add a task for today" });
  await entry.fill("XP layout test");
  await entry.press("Enter");
  await page.getByRole("button", { name: "Complete XP layout test", exact: true }).click();

  const opener = page.getByRole("button", { name: /Open progression details/ });
  await opener.focus();
  await opener.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Your Momentum" });
  await expect(dialog.getByRole("button", { name: "Close", exact: true })).toBeFocused();
  await expect(dialog.getByRole("progressbar", { name: "Progress to next Momentum level" })).toBeVisible();
  await expect(dialog.getByText("XP layout test", { exact: true })).toBeVisible();

  const cooking = dialog.getByRole("button", { name: /^Cooking/ });
  await cooking.click();
  await expect(cooking).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByText("XP layout test", { exact: true })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Show all" }).click();
  await expect(dialog.getByText("XP layout test", { exact: true })).toBeVisible();

  await dialog.getByRole("button", { name: "Journey" }).click();
  await expect(dialog.getByRole("heading", { name: "Milestone path" })).toBeVisible();
  await expect(dialog.getByRole("heading", { name: "Weekly results" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
});

test("both XP views fit phone widths with larger text and keep Close in reach", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 680 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.addStyleTag({ content: "html { font-size: 20px; }" });
  await page.getByRole("button", { name: /Open progression details/ }).click();

  const dialog = page.getByRole("dialog", { name: "Your Momentum" });
  const content = dialog.locator(".xp-breakdown-content");
  const close = dialog.getByRole("button", { name: "Close", exact: true });
  await expect(close).toHaveCSS("min-height", "44px");

  for (const viewport of [{ width: 375, height: 680 }, { width: 680, height: 375 }]) {
    await page.setViewportSize(viewport);
    for (const tab of ["Progress", "Journey"]) {
      await dialog.getByRole("button", { name: tab }).click();
      expect(await content.evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(await content.evaluate(el => el.clientWidth));
      await content.evaluate(el => { el.scrollTop = el.scrollHeight; });
      await expect(close).toBeInViewport();
    }
  }

  await close.click();
  await expect(dialog).toHaveCount(0);
});
