import { expect, test } from "@playwright/test";

test("Budget matches the period header and keeps compact category editing usable", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-03T12:00:00-05:00") });
  await page.goto("/finance");
  await page.getByRole("navigation", { name: "Finance sections" }).getByRole("button", { name: /Budget/ }).click();
  const totals = page.getByRole("region", { name: "Budget totals" });
  await expect(totals.locator("article > span")).toHaveText([
    "Expected income", "Actual income", "Expected spend", "Actual spend", "Unassigned",
  ]);

  const expenses = page.locator(".finance-budget-flow.flow-expense");
  const rows = expenses.locator("article");
  await expect(rows.nth(1)).toBeVisible();
  const first = (await rows.nth(0).boundingBox())!;
  const second = (await rows.nth(1).boundingBox())!;
  expect(second.x).toBeGreaterThan(first.x + first.width);
  expect(second.y).toBe(first.y);

  const rent = rows.filter({ has: page.getByText("Rent", { exact: true }) });
  const amount = rent.getByRole("textbox", { name: "Exact budget amount" });
  await expect(rent.getByRole("slider")).toBeVisible();
  await amount.fill("125.50");
  await amount.press("Enter");
  await expect(totals).toContainText("$125.50");
  await page.getByRole("button", { name: "Previous month" }).click();
  await expect(amount).toHaveValue("");
  await page.getByRole("button", { name: "Next month" }).click();
  await expect(amount).toHaveValue("125.5");

  await page.evaluate(async () => {
    const dbModule = "/src/database/db.ts";
    const { db } = await import(dbModule);
    const categories = await db.financeCategories.toArray();
    const rent = categories.find((category: { name: string }) => category.name === "Rent");
    const groceries = categories.find((category: { name: string }) => category.name === "Groceries");
    const timestamp = "2026-12-03T12:00:00Z";
    await db.financeBudgetAllocations.add({ month: "2026-12", categoryId: groceries.id, baseAmount: 50, rolloverAmount: 0, createdAt: timestamp, updatedAt: timestamp });
    await db.financeTransactions.bulkAdd([
      { type: "expense", date: "2026-12-03", merchant: "Test rent", amount: 125.50, categoryId: rent.id, tags: [], createdAt: timestamp, updatedAt: timestamp },
      { type: "expense", date: "2026-12-03", merchant: "Test groceries", amount: 81, categoryId: groceries.id, tags: [], createdAt: timestamp, updatedAt: timestamp },
    ]);
  });
  const groceries = rows.filter({ has: page.getByText("Groceries", { exact: true }) });
  await expect(rent.getByText("$125.50 spent", { exact: true })).toBeVisible();
  await expect(rent.getByText("100% used", { exact: true })).toBeVisible();
  await expect(rent.getByText("Over budget", { exact: true })).toHaveCount(0);
  await expect(groceries.getByText("162% used", { exact: true })).toBeVisible();
  await expect(groceries.getByText("Over budget", { exact: true })).toBeVisible();
  await expect(groceries.locator(".finance-budget-progress > i")).toHaveCSS("height", "7px");
  await expect(groceries.locator(".finance-budget-progress > i span")).toHaveCSS("background-color", "rgb(231, 160, 147)");

  await page.getByRole("button", { name: "Blur amounts" }).click();
  await expect(totals.locator("strong").first()).toHaveCSS("filter", "blur(8px)");
  await page.getByRole("button", { name: "Show amounts" }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  const narrowFirst = (await rows.nth(0).boundingBox())!;
  const narrowSecond = (await rows.nth(1).boundingBox())!;
  expect(narrowSecond.y).toBeGreaterThan(narrowFirst.y);
  expect(narrowSecond.x).toBe(narrowFirst.x);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
