import { expect, test } from "@playwright/test";

test("Finance keeps the tabs close to the Ledger at desktop, short-window, and phone widths", async ({ page }) => {
  await page.goto("/finance");
  const tabs = page.getByRole("navigation", { name: "Finance sections" });
  const ledger = page.locator(".finance-transactions-view");
  const heading = ledger.locator(".finance-section-heading");
  const composer = page.locator(".finance-transaction-composer");

  for (const [width, height] of [[1440, 900], [1120, 660], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await expect(heading.getByRole("heading", { name: "Transactions" })).toBeVisible();
    const tabBounds = (await tabs.boundingBox())!;
    const ledgerBounds = (await heading.boundingBox())!;
    expect(ledgerBounds.y - (tabBounds.y + tabBounds.height)).toBeLessThanOrEqual(14);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 1440) {
      const entryBounds = (await composer.boundingBox())!;
      expect(entryBounds.y + entryBounds.height).toBeLessThanOrEqual(height);
    }
    if (width === 390) {
      const first = (await heading.getByRole("button", { name: /Recurring/ }).boundingBox())!;
      const second = (await heading.getByRole("button", { name: "✓ Validate data" }).boundingBox())!;
      expect(Math.abs(first.y - second.y)).toBeLessThan(1);
    }
  }
});

test("Planner keeps Quick Add close to the Follow-through bar", async ({ page }) => {
  await page.goto("/planner");
  const bar = page.locator(".planner-week-segments");
  const quickAdd = page.locator(".planner-composer");
  for (const width of [1440, 1100, 768, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(bar).toBeVisible();
    await expect(quickAdd.getByText("Quick add", { exact: true })).toBeVisible();
    const barBounds = (await bar.boundingBox())!;
    const addBounds = (await quickAdd.boundingBox())!;
    expect(addBounds.y - (barBounds.y + barBounds.height)).toBeLessThanOrEqual(23);
  }
});
