import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date("2026-11-02T12:00:00-05:00") });
});

test("Home tasks survive a reload and backup export contains them", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("textbox", { name: "Add a task for today" }).fill("Browser backup check");
  await page.getByRole("textbox", { name: "Add a task for today" }).press("Enter");
  await expect(page.getByRole("button", { name: "Complete Browser backup check", exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole("button", { name: "Complete Browser backup check", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Settings", exact: true }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: /Export.*backup/i }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  let json = "";
  for await (const chunk of stream!) json += chunk.toString();
  const backup = JSON.parse(json);
  expect(backup.data.plannedActivities.some((activity: { title: string }) => activity.title === "Browser backup check")).toBe(true);
  await page.locator("input[type=file]").setInputFiles({ name: "test-backup.json", mimeType: "application/json", buffer: Buffer.from(json) });
  await expect(page.getByRole("region", { name: "Restore preview" })).toBeVisible();
  await page.getByRole("checkbox", { name: "I understand that my current data will be replaced." }).check();
  const safetyDownload = page.waitForEvent("download");
  await page.getByRole("button", { name: "Restore this backup" }).click();
  expect((await safetyDownload).suggestedFilename()).toContain("momentum-safety-");
  await expect(page.getByText(/records restored\./)).toBeVisible();
  await page.getByRole("link", { name: "Home", exact: true }).click();
  const complete = page.getByRole("button", { name: "Complete Browser backup check", exact: true });
  await expect(complete).toBeVisible();
  const lifetime = page.locator(".home-identity").getByRole("status");
  await expect(lifetime).toHaveText("0 tasks completed");
  await complete.click();
  await expect(lifetime).toHaveText("1 task completed");
  await page.reload();
  await expect(lifetime).toHaveText("1 task completed");
});

test("ledger entry places Category after Notes and Add below the fields", async ({ page }) => {
  const composer = page.locator(".finance-transaction-composer");
  await page.goto("/finance");
  const notes = composer.getByLabel("Notes");
  const category = composer.getByRole("combobox", { name: "Category" });
  const add = composer.getByRole("button", { name: "Add", exact: true });
  for (const width of [1440, 1120, 760, 390]) {
    await page.setViewportSize({ width, height: 900 });
    for (const type of ["Expense", "Investment"]) {
      await composer.getByRole("button", { name: type, exact: true }).click();
      const notesBox = (await notes.boundingBox())!;
      const categoryBox = (await category.boundingBox())!;
      const addBox = (await add.boundingBox())!;
      if (width > 560) {
        expect(categoryBox.x).toBeGreaterThanOrEqual(notesBox.x + notesBox.width);
        expect(categoryBox.y).toBeCloseTo(notesBox.y, 0);
      } else {
        expect(categoryBox.y).toBeGreaterThanOrEqual(notesBox.y + notesBox.height);
      }
      expect(addBox.y).toBeGreaterThanOrEqual(categoryBox.y + categoryBox.height);
    }
  }
  await page.setViewportSize({ width: 1120, height: 900 });
  await composer.getByRole("button", { name: "Expense", exact: true }).click();
  await notes.press("Tab");
  await expect(category).toBeFocused();
  await category.fill("Dining");
  await composer.getByRole("option", { name: "Dining" }).click();
  await expect(category).toHaveValue("Dining");
});

test("ledger entry keeps decimal amounts and edits after reload", async ({ page }) => {
  await page.goto("/finance");
  await page.getByRole("button", { name: "Accounts", exact: true }).click();
  await page.getByRole("button", { name: "＋ Add account", exact: true }).click();
  await page.getByRole("textbox", { name: "Account name" }).fill("Test checking");
  await page.getByRole("button", { name: "Save account", exact: true }).click();
  await page.getByRole("button", { name: "Transactions", exact: true }).click();
  const composer = page.locator(".finance-transaction-composer");
  await expect(composer.getByRole("heading", { name: "Quick entry" })).toBeVisible();
  await expect(composer.getByText("Record money in seconds.")).toHaveCount(0);
  await composer.getByLabel("Merchant").fill("Test merchant");
  await composer.getByLabel("Amount").fill("12.34");
  await composer.getByLabel("Notes").fill("Original note");
  await composer.getByLabel("Notes").press("Enter");
  const row = page.locator(".finance-transaction-table>article").filter({ hasText: "Test merchant" });
  await expect(row).toContainText("12.34");
  await row.getByRole("button", { name: "Edit", exact: true }).click();
  await composer.getByLabel("Amount").fill("15.67");
  await composer.getByLabel("Notes").fill("Updated note");
  await composer.getByRole("button", { name: "Update" }).click();
  await expect(row).toContainText("15.67");
  await page.reload();
  await expect(row).toContainText("15.67");
  await expect(row).toContainText("Updated note");
});

test("ledger entry retains a locked date and returns focus to Merchant after each add", async ({ page }) => {
  await page.goto("/finance");
  await page.getByRole("button", { name: "Accounts", exact: true }).click();
  await page.getByRole("button", { name: "＋ Add account", exact: true }).click();
  await page.getByRole("textbox", { name: "Account name" }).fill("Test checking");
  await page.getByRole("button", { name: "Save account", exact: true }).click();
  await page.getByRole("button", { name: "Transactions", exact: true }).click();

  const composer = page.locator(".finance-transaction-composer");
  const date = composer.getByLabel("Date", { exact: true });
  const lock = composer.getByRole("button", { name: "Keep date after adding" });
  const merchant = composer.getByLabel("Merchant");
  const amount = composer.getByLabel("Amount");
  const add = composer.getByRole("button", { name: "Add", exact: true });
  await expect(lock).toHaveAttribute("aria-pressed", "false");
  await date.fill("2026-11-01");
  await lock.press("Space");
  await expect(lock).toHaveAttribute("aria-pressed", "true");
  await merchant.fill("First batch receipt");
  await amount.fill("12.34");
  await amount.press("Enter");
  await expect(merchant).toBeFocused();
  await expect(merchant).toHaveValue("");
  await expect(date).toHaveValue("2026-11-01");

  await lock.click();
  await expect(date).toHaveValue("2026-11-01");
  await merchant.fill("Last batch receipt");
  await amount.fill("15.67");
  await add.click();
  await expect(merchant).toBeFocused();
  await expect(date).toHaveValue("2026-11-02");
  await expect(page.locator(".finance-transaction-table")).toContainText("Last batch receipt");
});
