import { test, expect } from '@playwright/test';
test.skip(process.env.EXPECT_TEST_APP !== 'true', 'Test-only preview');
test('Athletics sample week, completion, movement and edits', async ({ page }) => {
  await page.goto('/design-lab.html?concept=d&page=athletics');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.oa-day')).toHaveCount(7);
  await expect(page.locator('.oa-day').first()).toContainText('Sun');
  await expect(page.locator('.oa-day').last()).toContainText('Sat');
  await page.locator('.oa').screenshot({ path:'/tmp/momentum-orbit-athletics.png', animations:'disabled' });
  await page.getByLabel('Session day', { exact:true }).selectOption('6');
  await expect(page.locator('.oa-day').last()).toContainText('Upper A');
  await page.getByRole('button', { name:'Mark complete', exact:true }).click();
  await expect(page.locator('.oa-tally')).toContainText('2 / 5');
  await page.getByRole('button', { name:'Remove session', exact:true }).click();
  await expect(page.locator('.oa-session')).toHaveCount(4);
  await page.getByRole('button', { name:'Undo removal', exact:true }).click();
  await expect(page.locator('.oa-session')).toHaveCount(5);
  await page.getByRole('button', { name:'Build / Edit Block', exact:true }).click();
  await page.getByLabel('Session name', { exact:true }).fill('Upper revised');
  await page.locator('.oa').screenshot({ path:'/tmp/momentum-orbit-athletics-edit.png', animations:'disabled' });
  await page.getByRole('button', { name:'Apply sample changes', exact:true }).click();
  await expect(page.locator('.oa-day').last()).toContainText('Upper revised');
  await page.getByLabel('Name', { exact:true }).fill('Extra practice');
  await page.getByRole('button', { name:'+ Add sample session', exact:true }).click();
  await expect(page.locator('.oa-session')).toHaveCount(6);
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
  await page.reload();
  await expect(page.locator('.oa-session')).toHaveCount(5);
  for (const width of [1440,1024,768,375]) {
    await page.setViewportSize({ width, height:900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});
