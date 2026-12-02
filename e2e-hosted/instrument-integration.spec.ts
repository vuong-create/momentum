import { test, expect } from '@playwright/test';
test.skip(process.env.EXPECT_TEST_APP !== 'true', 'Test branch integration');
test.use({ timezoneId: 'America/New_York' });
test('real Home tasks, saved reflections and XP remain connected', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-30T13:29:59-05:00') });
  await page.goto('/');
  const input = page.getByRole('textbox', { name:'Add a task for today' });
  await input.fill('Integrated design check'); await input.press('Enter');
  await expect(page.getByRole('button', { name:'Complete Integrated design check', exact:true })).toBeVisible();
  await page.getByRole('button', { name:/^Save quote by/ }).click();
  await expect(page.getByRole('button', { name:/^Remove quote by/ })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name:/^Save Chinese idiom/ }).click();
  await expect(page.getByRole('button', { name:/^Remove Chinese idiom/ })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByRole('button', { name:'Complete Integrated design check', exact:true })).toBeVisible();
  await expect(page.locator('.daily-quote-save[aria-pressed=true]')).toHaveCount(2);
  await page.getByRole('button', { name:/Open progression details/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name:'Close', exact:true }).click();
  await expect(page.getByRole('progressbar', { name:'Current half hour' })).toHaveAttribute('aria-valuenow','1799');
  await page.clock.runFor(1000);
  await expect(page.getByRole('progressbar', { name:'Current half hour' })).toHaveAttribute('aria-valuenow','0');
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path:'/tmp/momentum-integrated-home.png', fullPage:true });
  for (const width of [1440,1024,768,390,320]) {
    await page.setViewportSize({ width,height:900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(width)).toBe(true);
  }
});
test('live pages render, and Finance ledger remains usable', async ({ page }) => {
  await page.goto('/finance');
  await page.getByRole('button', { name:'○ Accounts', exact:true }).click();
  await page.getByRole('button', { name:'＋ Add account', exact:true }).click();
  await page.getByRole('textbox', { name:'Account name' }).fill('Browser test account');
  await page.getByRole('button', { name:'Save account', exact:true }).click();
  await page.getByRole('button', { name:'≡ Transactions', exact:true }).click();
  const form = page.locator('.finance-transaction-composer');
  await form.getByLabel('Merchant').fill('Test merchant');
  await form.getByLabel('Amount').fill('12.34');
  await form.getByLabel('Notes').fill('Keep this detail');
  await form.getByLabel('Notes').press('Enter');
  await expect(page.locator('.finance-transaction-table')).toContainText('12.34');
  await page.reload();
  await expect(page.locator('.finance-transaction-table')).toContainText('Keep this detail');
  for (const section of ['◇ Overview', '↗ Reports']) {
    await page.getByRole('button', { name:section, exact:true }).click();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path:section.includes('Overview') ? '/tmp/momentum-integrated-finance.png' : '/tmp/momentum-integrated-reports.png', fullPage:true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  for (const path of ['/planner','/progress','/athletics']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path).toBe(true);
  }
});
