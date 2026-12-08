import { expect, test } from "@playwright/test";

test("combined Finance reports show monthly spending, pace, and spending room", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-03T12:00:00-05:00") });
  await page.goto("/finance");
  const sections = page.getByRole("navigation", { name: "Finance sections" });
  await expect(sections.getByRole("button", { name: "Transactions", pressed: true })).toBeVisible();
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
    await db.financeTransactions.add({ ...timestamps, date: "2026-11-02", merchant: "Reports test landlord", type: "expense", amount: 350, categoryId: rent, tags: [] });
  });

  await sections.getByRole("button", { name: /Reports/ }).click();
  await expect(page.getByText("Month pace", { exact: true })).toBeVisible();
  const room = page.locator(".finance-spending-room");
  await expect(room).toContainText("$450.00");
  await room.getByText("How it’s calculated").click();
  await expect(room).toContainText("$1,000.00");
  const category = page.getByRole("region", { name: "Spending by category" }).locator("summary").filter({ hasText: "Reports test dining" });
  const rent = page.locator(".finance-report-categories-grid summary").filter({ hasText: "Reports test rent" });
  const mix = page.getByRole("group", { name: "Spending mix" });
  const diningSegment = mix.getByRole("button", { name: "Reports test dining" });
  const tooltip = page.getByRole("tooltip");
  await diningSegment.hover();
  await expect(tooltip).toContainText("Reports test dining");
  await expect(tooltip).toContainText("$300.00 spent");
  await mix.getByRole("button", { name: "Reports test rent" }).focus();
  await expect(tooltip).toContainText("Reports test rent");
  await page.keyboard.press("Escape");
  await expect(tooltip).toHaveCount(0);
  await expect(category).toContainText("$100.00 over");
  const first = (await category.boundingBox())!;
  const second = (await rent.boundingBox())!;
  expect(second.x).toBeGreaterThan(first.x + first.width);
  expect(second.y).toBe(first.y);
  const reportFill = rent.locator(".finance-pixel-fill");
  const rentColor = await reportFill.evaluate((bar) => getComputedStyle(bar).backgroundColor);
  await expect(rent.locator(".finance-pixel-track")).toHaveCSS("border-top-width", "1px");
  await expect(rent.locator(".finance-pixel-grid")).toHaveCSS("height", "8px");
  await category.click();
  await expect(category.locator("..")).toContainText("Rolled in");
  await expect(page.getByRole("heading", { name: "More analytics" })).toHaveCount(0);
  await expect(page.getByText("Where the plan came from")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Top merchants" })).toBeVisible();
  const rhythm = page.getByRole("region", { name: "Spending rhythm" });
  await expect(rhythm.getByRole("listitem").first()).toContainText("Days 1–7");
  await expect(rhythm.getByRole("listitem").first()).toContainText("$400.00");
  const changes = page.getByRole("region", { name: "Biggest changes" });
  await expect(changes).toContainText("Compared with November 2026");
  await expect(changes.getByRole("listitem").filter({ hasText: "Reports test rent" })).toContainText("-$250.00");
  await expect(page.getByText("Net worth history", { exact: true })).toHaveCount(0);

  await page.getByRole("button", { name: "Blur amounts" }).click();
  await expect(room.locator(":scope > strong")).toHaveCSS("filter", "blur(8px)");
  await diningSegment.hover();
  await expect(tooltip).toHaveText("Reports test dining");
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
  await expect(rhythm.getByRole("listitem")).toHaveCount(12);
  await expect(rhythm.getByRole("listitem").nth(10)).toContainText("$350.00");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await sections.getByRole("button", { name: /Budget/ }).click();
  const budgetRent = page.locator(".finance-budget-flow article").filter({ hasText: "Reports test rent" });
  await expect(budgetRent.locator(".finance-pixel-fill")).toHaveCSS("background-color", rentColor);
  await expect(budgetRent.locator(".finance-pixel-track")).toHaveCSS("height", "12px");

  await page.setViewportSize({ width: 1440, height: 900 });
  await sections.getByRole("button", { name: /Reports/ }).click();
  const rentLedger = page.getByRole("button", { name: "View transactions for Reports test rent" });
  await expect(rentLedger).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(rentLedger).toHaveCSS("border-top-width", "0px");
  await expect(rentLedger).toHaveCSS("width", "24px");
  await rentLedger.click();
  const filters = page.getByRole("region", { name: "Ledger filters" });
  const ledgerRows = page.locator(".finance-transaction-table > article");
  await expect(filters.getByLabel("Period")).toHaveValue("2026-12");
  await expect(filters.getByLabel("Category").locator("option:checked")).toHaveText("Reports test rent");
  await expect(ledgerRows).toHaveCount(1);
  await expect(ledgerRows.first()).toContainText("$100.00");

  await sections.getByRole("button", { name: /Reports/ }).click();
  await page.getByRole("button", { name: "Year", exact: true }).click();
  await rentLedger.click();
  await expect(filters.getByLabel("Period")).toHaveValue("2026");
  await expect(ledgerRows).toHaveCount(2);
  await expect(ledgerRows.first()).toContainText("$350.00");
});

test("Spending Texture switches ranks without growing the card", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-03T12:00:00-05:00") });
  await page.goto("/finance");
  await page.evaluate(async () => {
    const dbModule = "/src/database/db.ts";
    const { db } = await import(dbModule);
    const timestamp = "2026-12-03T12:00:00Z";
    await db.financeTransactions.bulkAdd(Array.from({ length: 27 }, (_, index) => ({
      date: "2026-12-03", type: "expense", merchant: `Merchant ${index + 1}`, amount: 27 - index, tags: [], createdAt: timestamp, updatedAt: timestamp,
    })));
    await db.financeTransactions.bulkAdd([
      { date: "2026-11-03", type: "expense", merchant: "Merchant 1 ", amount: 5, tags: [], createdAt: timestamp, updatedAt: timestamp },
      { date: "2026-12-03", type: "income", merchant: "Merchant 1", amount: 9, tags: [], createdAt: timestamp, updatedAt: timestamp },
    ]);
  });
  await page.getByRole("navigation", { name: "Finance sections" }).getByRole("button", { name: /Reports/ }).click();
  const panel = page.getByRole("region", { name: "Top merchants" });
  const list = panel.getByRole("region", { name: "Ranked merchant spending" });
  await expect(list.getByRole("listitem")).toHaveCount(10);
  const before = (await panel.boundingBox())!.height;
  await panel.getByRole("button", { name: "Top 25" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(25);
  await expect(list.getByRole("listitem").last()).toContainText("Merchant 25");
  expect((await panel.boundingBox())!.height).toBe(before);
  await list.focus();
  await list.press("End");
  await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await panel.getByRole("button", { name: "Top 10" }).click();
  await expect(list.getByRole("listitem")).toHaveCount(10);
  expect(await list.evaluate((element) => element.scrollTop)).toBe(0);
  const merchantShortcut = panel.getByRole("button", { name: "View transactions for Merchant 1", exact: true });
  await expect(merchantShortcut).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await merchantShortcut.click();
  const filters = page.getByRole("region", { name: "Ledger filters" });
  const rows = page.locator(".finance-transaction-table > article");
  await expect(filters.getByLabel("Merchant")).toHaveValue("Merchant 1");
  await expect(filters.getByLabel("Period")).toHaveValue("2026-12");
  await expect(filters.getByLabel("Category")).toHaveValue("all");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("$27.00");
  await page.getByRole("navigation", { name: "Finance sections" }).getByRole("button", { name: /Reports/ }).click();
  await page.getByRole("button", { name: "Year", exact: true }).click();
  await merchantShortcut.click();
  await expect(filters.getByLabel("Period")).toHaveValue("2026");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("$5.00");
});
