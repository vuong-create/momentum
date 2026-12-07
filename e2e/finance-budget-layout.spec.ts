import { expect, test } from "@playwright/test";

test("Budget matches the period header and keeps compact category editing usable", async ({ page }, testInfo) => {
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
  const groups = expenses.locator(".finance-budget-expense-group");
  await expect(groups).toHaveCount(5);
  const home = groups.filter({ has: page.getByText("Home & essentials", { exact: true }) });
  const food = groups.filter({ has: page.getByText("Food", { exact: true }) });
  const other = groups.filter({ has: page.getByText("Other", { exact: true }) });
  await expect(home.getByText("Clothing", { exact: true })).toBeVisible();
  await expect(food.getByText("Groceries", { exact: true })).toBeVisible();
  await expect(other.getByText("Subscriptions", { exact: true })).toBeVisible();
  const rent = home.locator("article").filter({ has: page.getByText("Rent", { exact: true }) });
  const household = home.locator("article").filter({ has: page.getByText("Household", { exact: true }) });
  const first = (await rent.boundingBox())!;
  const second = (await household.boundingBox())!;
  expect(second.x).toBeGreaterThan(first.x + first.width);
  expect(second.y).toBe(first.y);

  await expect(rent.getByText("$0.00 spent", { exact: true })).toBeVisible();
  const amount = rent.getByRole("textbox", { name: "Exact budget amount" });
  const slider = rent.getByRole("slider");
  const progress = rent.locator(".finance-budget-progress > i");
  await expect(slider).toBeVisible();
  const progressBounds = (await progress.boundingBox())!;
  const sliderBounds = (await slider.boundingBox())!;
  expect(sliderBounds.x).toBe(progressBounds.x);
  expect(sliderBounds.y).toBeGreaterThan(progressBounds.y + progressBounds.height);
  await home.locator("summary").click();
  await expect(slider).toBeHidden();
  await home.locator("summary").click();
  await expect(slider).toBeVisible();
  await amount.fill("125.50");
  await amount.press("Enter");
  await expect(totals).toContainText("$125.50");
  await expect(totals.locator("article").nth(2).locator("strong > span[aria-hidden]")).toHaveText("$125.50");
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
    await db.financeCategories.add({ name: "Custom expense", flowType: "expense", sortOrder: 100, createdAt: timestamp, updatedAt: timestamp });
    await db.financeBudgetAllocations.add({ month: "2026-12", categoryId: groceries.id, baseAmount: 50, rolloverAmount: 0, createdAt: timestamp, updatedAt: timestamp });
    await db.financeTransactions.bulkAdd([
      { type: "expense", date: "2026-12-03", merchant: "Test rent", amount: 125.50, categoryId: rent.id, tags: [], createdAt: timestamp, updatedAt: timestamp },
      { type: "expense", date: "2026-12-03", merchant: "Test groceries", amount: 81, categoryId: groceries.id, tags: [], createdAt: timestamp, updatedAt: timestamp },
    ]);
  });
  const groceries = rows.filter({ has: page.getByText("Groceries", { exact: true }) });
  await expect(other.getByText("Custom expense", { exact: true })).toBeVisible();
  await expect(rent.getByText("$125.50 spent", { exact: true })).toBeVisible();
  await expect(home.locator("summary")).toContainText("$125.50 spent / $125.50 available");
  await expect(rent.getByText("100% used", { exact: true })).toBeVisible();
  await expect(rent.getByText("Over budget", { exact: true })).toHaveCount(0);
  await expect(groceries.getByText("162% used", { exact: true })).toBeVisible();
  await expect(groceries.getByText("Over budget", { exact: true })).toBeVisible();
  await expect(groceries.locator(".finance-pixel-track")).toHaveCSS("border-top-width", "1px");
  await expect(groceries.locator(".finance-pixel-grid")).toHaveCSS("height", "8px");
  await expect(groceries.locator(".finance-pixel-grid")).toHaveCSS("mask-image", /^repeating-linear-gradient/);
  const balanceLabel = rent.locator(".finance-category-balance button small");
  await expect(balanceLabel).toHaveText("Current balance");
  expect(await balanceLabel.evaluate((label) => label.getBoundingClientRect().height)).toBeLessThan(20);
  await expect(groceries.locator(".finance-pixel-fill")).toHaveCSS("background-color", "rgb(231, 160, 147)");
  await expect(groceries.locator(".finance-pixel-fill")).toHaveCSS("transition-duration", "0.36s, 0.18s");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(groceries.locator(".finance-pixel-fill")).toHaveCSS("transition-duration", /^0(?:\.001)?s$/);
  await food.screenshot({ path: testInfo.outputPath("finance-budget-controls.png"), animations: "disabled" });

  await page.getByRole("button", { name: "Blur amounts" }).click();
  await expect(totals.locator("strong").first()).toHaveCSS("filter", "blur(8px)");
  await expect(home.locator("summary small")).toHaveCSS("filter", "blur(8px)");
  await page.getByRole("button", { name: "Show amounts" }).click();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => home.evaluate((group) => {
    const rows = Array.from(group.querySelectorAll("article"));
    const first = rows.find(row => row.querySelector("strong")?.textContent === "Rent")!.getBoundingClientRect();
    const second = rows.find(row => row.querySelector("strong")?.textContent === "Household")!.getBoundingClientRect();
    return Math.abs(second.x - first.x) < 1 && second.y > first.y;
  })).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await slider.press("ArrowRight");
  await expect(amount).toHaveValue("150");
});
