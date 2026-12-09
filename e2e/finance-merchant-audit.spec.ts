import { expect, test } from "@playwright/test";

test("Validate data can correct a merchant without reopening either closed month", async ({ page }) => {
  await page.clock.install({ time: new Date("2026-12-09T12:00:00-05:00") });
  await page.goto("/finance");
  await page.getByRole("button", { name: "Accounts", exact: true }).click();
  await page.getByRole("button", { name: "＋ Add account", exact: true }).click();
  await page.getByRole("textbox", { name: "Account name" }).fill("Test checking");
  await page.getByRole("button", { name: "Save account", exact: true }).click();
  await page.getByRole("button", { name: "Transactions", exact: true }).click();

  const composer = page.locator(".finance-transaction-composer");
  for (const [date, merchant, amount] of [["2026-11-04", "Aldii", "12.34"], ["2026-12-03", "Aldi", "23.45"]]) {
    await composer.getByLabel("Date", { exact: true }).fill(date);
    await composer.getByLabel("Merchant").fill(merchant);
    await composer.getByLabel("Amount").fill(amount);
    await composer.getByRole("button", { name: "Add", exact: true }).click();
    await expect(page.locator(".finance-transaction-table article").filter({ hasText: amount })).toContainText(merchant);
  }
  await page.getByRole("button", { name: "Budget", exact: true }).click();
  await expect(page.locator(".finance-page-header").getByRole("status")).toHaveText("2 transactions logged");
  await page.getByRole("button", { name: "Previous month" }).click();
  for (const month of ["November", "December"]) {
    const close = page.locator(".finance-close-modal");
    await page.getByRole("button", { name: "Close month →" }).click();
    await expect(close.getByRole("heading", { name: `${month} 2026` })).toBeVisible();
    for (let index = 0; index < 3; index++) await close.getByRole("button", { name: "Continue →" }).click();
    await close.getByRole("button", { name: "Close month", exact: true }).click();
    await expect(page.getByRole("button", { name: /Closed · Reopen/ })).toBeVisible();
    if (month === "November") await page.getByRole("button", { name: "Next month" }).click();
  }

  await page.getByRole("button", { name: "Transactions", exact: true }).click();
  await page.getByRole("button", { name: "✓ Validate data" }).click();
  const audit = page.getByRole("dialog", { name: "Validation results" });
  const issue = audit.locator("article").filter({ hasText: "Possible merchant spelling variation" });
  await issue.getByRole("button", { name: "Edit name" }).click();
  const selector = issue.getByRole("combobox", { name: "Transaction", exact: true });
  await expect(selector).toBeFocused();
  await selector.selectOption({ label: await selector.getByRole("option", { name: /2026-11-04 · Aldii/ }).innerText() });
  await expect(issue.getByLabel("Merchant name")).toHaveValue("Aldii");
  await page.setViewportSize({ width: 375, height: 720 });
  const editor = issue.locator("form");
  expect(await editor.evaluate(el => el.scrollWidth)).toBeLessThanOrEqual(await editor.evaluate(el => el.clientWidth));
  await issue.getByLabel("Merchant name").fill("Aldi");
  await issue.getByRole("button", { name: "Save name" }).click();
  await expect(audit.getByRole("status")).toContainText("Merchant name saved");
  await expect(issue).toHaveCount(0);

  await audit.getByRole("button", { name: "Done" }).click();
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.reload();
  const renamed = page.locator(".finance-transaction-table article").filter({ hasText: "12.34" });
  await expect(renamed.getByText("Aldi", { exact: true })).toBeVisible();
  await expect(page.locator(".finance-page-header").getByRole("status")).toHaveText("2 transactions logged");
  await page.getByRole("button", { name: "Budget", exact: true }).click();
  await expect(page.getByRole("button", { name: /Closed · Reopen/ })).toBeVisible();
  await page.getByRole("button", { name: "Previous month" }).click();
  await expect(page.getByRole("button", { name: /Closed · Reopen/ })).toBeVisible();
});
