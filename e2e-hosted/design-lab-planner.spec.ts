import { test, expect } from '@playwright/test';
test.skip(process.env.EXPECT_TEST_APP !== 'true', 'Test preview only');
test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-30T18:32:00Z') });
  await page.goto('/design-lab.html?concept=d&page=planner');
  await page.evaluate(() => document.fonts.ready);
});

test('planner week, day selection and linked habit completion', async ({ page }) => {
  await expect(page.locator('.op-day')).toHaveCount(7);
  await expect(page.locator('.op-day').first()).toContainText('Sun');
  await expect(page.locator('.op-day').last()).toContainText('Sat');
  await page.locator('.op').screenshot({ path: '/tmp/momentum-orbit-planner.png', animations: 'disabled' });
  await page.getByRole('button', { name: 'Complete Read 10 pages', exact: true }).click();
  await page.getByRole('button', { name: 'Open Habits & heatmaps' }).click();
  await expect(page.getByRole('button', { name: 'Reopen Read 10 pages' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-heat-day="2026-11-30"]')).toContainText('1');
  await page.getByRole('button', { name: 'Reopen Read 10 pages' }).click();
  await page.getByRole('button', { name: 'Weekly planner', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Complete Read 10 pages', exact: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'New planner task' }).fill('One preview task');
  await page.getByRole('textbox', { name: 'New planner task' }).press('Enter');
  await expect(page.locator('.op-task').first()).toContainText('One preview task');
  await page.getByRole('button', { name: 'Next week', exact: true }).click();
  await expect(page.locator('.op-week-heading h2')).toHaveText('Next week');
  await page.getByRole('button', { name: 'Today', exact: true }).click();
  await expect(page.locator('.op-day[aria-pressed=true]')).toContainText('TODAY');
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
  await page.reload();
  await expect(page.getByText('One preview task', { exact: true })).toHaveCount(0);
});

test('habits support schedules, flexible planning and accessible heatmap', async ({ page }) => {
  await page.getByRole('button', { name: 'Open Habits & heatmaps' }).click();
  await page.locator('.op').screenshot({ path: '/tmp/momentum-orbit-habits.png', animations: 'disabled' });
  const today = page.locator('[data-heat-day="2026-11-30"]');
  await today.focus(); await today.press('ArrowUp');
  await expect(page.locator('[data-heat-day="2026-11-29"]')).toBeFocused();
  await expect(page.locator('.op-map-detail')).toContainText('Nov 29');
  await page.getByLabel('Range', { exact: true }).selectOption('12');
  await expect(page.locator('[data-heat-day]')).toHaveCount(84);
  await page.getByLabel('Habit', { exact: true }).selectOption('reading');
  await expect(page.locator('.op-map-detail')).toContainText('No check-ins recorded');
  await page.getByRole('button', { name: '+ New habit', exact: true }).click();
  await page.getByLabel('Habit name', { exact: true }).fill('Stretch each morning');
  await page.getByRole('button', { name: 'Save sample habit', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Stretch each morning' })).toBeVisible();
  await page.getByRole('button', { name: 'Weekly planner', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Complete Stretch each morning' })).toBeVisible();
  await page.getByRole('button', { name: 'Open Habits & heatmaps' }).click();
  await page.getByRole('button', { name: 'Plan today', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Complete Go for a walk' })).toHaveCount(1);
  await page.getByRole('button', { name: 'Open Habits & heatmaps' }).click();
  await page.getByRole('button', { name: 'Plan today', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Complete Go for a walk' })).toHaveCount(1);
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
});

test('both views fit desktop, tablet and phone at 125%', async ({ page }) => {
  for (const width of [1440, 1024, 768, 375]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.getByRole('button', { name: 'Open Habits & heatmaps' }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width === 375) await page.locator('.op').screenshot({ path: '/tmp/momentum-orbit-habits-mobile.png', animations: 'disabled' });
    await page.getByRole('button', { name: 'Weekly planner', exact: true }).click();
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Next week', exact: true }).focus();
  await expect(page.getByRole('button', { name: 'Next week', exact: true })).toBeFocused();
});
