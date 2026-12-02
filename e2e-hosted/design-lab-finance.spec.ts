import { test, expect } from '@playwright/test';
test.skip(process.env.EXPECT_TEST_APP !== 'true', 'Test-only Finance design');
test.beforeEach(async ({ page }) => {
  await page.goto('/design-lab.html?concept=d&page=finance');
  await page.evaluate(() => document.fonts.ready);
});

test('approved Finance views stay isolated', async ({ page }) => {
  await expect(page.locator('.of-tabs button')).toHaveText(['Overview', 'Reports']);
  for (const selector of ['.of', '.of-stats article', '.of-flow']) {
    const color = await page.locator(selector).first().evaluate(e => getComputedStyle(e).backgroundColor);
    const channels = color.match(/\d+/g)!.slice(0, 3).map(Number);
    expect(channels[0]).toBe(channels[1]);
    expect(channels[1]).toBe(channels[2]);
  }
  await expect(page.locator('.of-category-grid > div')).toHaveCount(17);
  await expect(page.locator('.of-category-grid')).toContainText('$12.00 over');
  await expect(page.locator('.of')).not.toContainText('NET WORTH');
  await page.locator('.of').screenshot({ path: '/tmp/momentum-orbit-finance-overview.png', animations: 'disabled' });
  await page.getByRole('button', { name: 'Reports', exact: true }).click();
  await expect(page.locator('.of-networth')).toBeVisible();
  await page.locator('.of').screenshot({ path: '/tmp/momentum-orbit-finance-reports.png', animations: 'disabled' });
  const monthly = await page.locator('.of-stats article').nth(1).locator('strong').textContent();
  await page.getByRole('button', { name: 'Year', exact: true }).click();
  await expect(page.locator('.of-stats article').nth(1).locator('strong')).not.toHaveText(monthly!);
  await page.getByRole('button', { name: 'Hide amounts', exact: true }).click();
  await expect(page.locator('.of-stats').first()).not.toContainText('$');
  await expect(page.locator('.of-networth')).not.toContainText('$');
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
});

test('all Finance views fit at 125% on desktop and phone', async ({ page }) => {
  for (const width of [1440, 1024, 768, 375]) {
    await page.setViewportSize({ width, height: 900 });
    for (const section of ['Overview', 'Reports']) {
      await page.getByRole('button', { name: section, exact: true }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${section} at ${width}`).toBe(true);
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Overview', exact: true }).focus();
  await expect(page.getByRole('button', { name: 'Overview', exact: true })).toBeFocused();
});
