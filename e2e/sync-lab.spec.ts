import { expect, test } from "@playwright/test";

test("sample data is isolated, persists, and can be written in an open offline tab", async ({ browser, page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/sync-lab.html");
  await expect(page.getByRole("status")).toHaveText("Local only · no cloud configured");
  await expect(page.getByRole("button", { name: "Log sample workout" })).toBeDisabled();
  await page.getByRole("button", { name: "Add sample block" }).click();
  await page.getByRole("button", { name: "Log sample workout" }).click();
  await expect(page.getByText("Sample bench press", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add sample task" }).click();
  await page.getByRole("button", { name: "Complete task" }).click();
  await expect(page.getByRole("button", { name: "Reopen task" })).toBeVisible();
  const context = page.context();
  await context.setOffline(true);
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Check off sample habit" }).click();
  await page.getByRole("button", { name: "Add sample transaction" }).click();
  await expect(page.getByText("Sample Lift", { exact: true })).toHaveCount(1);
  await expect(page.getByText(/\$12\.34/)).toBeVisible();
  await context.setOffline(false);
  await page.reload();
  await expect(page.getByRole("listitem")).toHaveCount(5);
  const names = await page.evaluate(async () => (await indexedDB.databases()).map(({ name }) => name));
  expect(names).toEqual(["MomentumSampleSyncLabV1-local"]);

  for (const viewport of [{ width: 375, height: 812 }, { width: 812, height: 375 }]) {
    await page.setViewportSize(viewport);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
  }
  const other = await browser.newContext();
  try {
    const otherPage = await other.newPage();
    await otherPage.goto("/sync-lab.html");
    await expect(otherPage.getByText("No samples yet.")).toBeVisible();
  } finally { await other.close(); }
});
