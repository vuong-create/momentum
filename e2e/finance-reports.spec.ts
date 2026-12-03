import { expect, test } from "@playwright/test";

test("combined Finance reports show monthly spending, pace, and spending room", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-03T12:00:00-05:00") });
  await page.goto("/finance");
  const sections = page.getByRole("navigation", { name: "Finance sections" });
  await expect(sections.getByRole("button", { name: /Transactions/ })).toHaveClass("is-selected");
  await expect(sections.getByRole("button", { name: /Overview/ })).toHaveCount(0);

  await page.evaluate(async () => {
    const dbModule = "/src/database/db.ts";
    const { db } = await import(dbModule);
    const timestamps = { createdAt: "2026-12-01T12:00:00Z", updatedAt: "2026-12-01T12:00:00Z" };
    const dining = await db.financeCategories.add({ ...timestamps, flowType: "expense", name: "Reports test dining", sortOrder: 100 });
    const rent = await db.financeCategories.add({ ...timestamps, flowType: "expense", name: "Reports test rent", sortOrder: 101 });
    const income = await db.financeCategories.add({ ...timestamps, flowType: "income", name: "Reports test income", sortOrder: 102 });
    await db.financeBudgetAllocations.bulkAdd([
      { ...timestamps, month: "2026-12", categoryId: dining, baseAmount: 200, rolloverAmount: 0 },
      { ...timestamps, month: "2026-12", categoryId: rent, baseAmount: 3800, rolloverAmount: 0 },
      { ...timestamps, month: "2026-12", categoryId: income, baseAmount: 5000, rolloverAmount: 0 },
    ]);
    await db.financeTransactions.add({ ...timestamps, date: "2026-12-02", merchant: "Reports test merchant", type: "expense", amount: 300, categoryId: dining, tags: [] });
    await db.financeTransactions.add({ ...timestamps, date: "2026-12-02", merchant: "Reports test landlord", type: "expense", amount: 100, categoryId: rent, tags: [] });
  });

  await sections.getByRole("button", { name: /Reports/ }).click();
  await expect(page.getByText("Month pace", { exact: true })).toBeVisible();
  const room = page.locator(".finance-spending-room");
  await expect(room).toContainText("$450.00");
  await room.getByText("How it’s calculated").click();
  await expect(room).toContainText("$1,000.00");
  const category = page.getByRole("region", { name: "Spending by category" }).locator("summary").filter({ hasText: "Reports test dining" });
  const rent = page.locator(".finance-report-categories-grid summary").filter({ hasText: "Reports test rent" });
  await expect(category).toContainText("$100.00 over");
  const first = (await category.boundingBox())!;
  const second = (await rent.boundingBox())!;
  expect(second.x).toBeGreaterThan(first.x + first.width);
  expect(second.y).toBe(first.y);
  const reportFill = rent.locator(".finance-pixel-fill");
  const rentColor = await reportFill.evaluate((bar) => getComputedStyle(bar).backgroundColor);
  await expect(rent.locator(".finance-pixel-track")).toHaveCSS("height", "8px");
  await category.click();
  await expect(category.locator("..")).toContainText("Rolled in");
  await expect(page.getByRole("heading", { name: "More analytics" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Top merchants" })).toBeVisible();
  await expect(page.getByText("Net worth history", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "Blur amounts" }).click();
  await expect(room.locator(":scope > strong")).toHaveCSS("filter", "blur(8px)");
  await page.getByRole("button", { name: "Show amounts" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole("region", { name: "Spending by category" })).toBeVisible();
  expect((await rent.boundingBox())!.x).toBe((await category.boundingBox())!.x);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Previous month" }).click();
  await expect(page.getByText("November 2026", { exact: true }).first()).toBeVisible();
  await expect(room).toHaveCount(0);
  await page.getByRole("button", { name: "Year", exact: true }).click();
  await expect(category).toContainText("$300.00");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await sections.getByRole("button", { name: /Budget/ }).click();
  const budgetRent = page.locator(".finance-budget-flow article").filter({ hasText: "Reports test rent" });
  await expect(budgetRent.locator(".finance-pixel-fill")).toHaveCSS("background-color", rentColor);
  await expect(budgetRent.locator(".finance-pixel-track")).toHaveCSS("height", "8px");
});
