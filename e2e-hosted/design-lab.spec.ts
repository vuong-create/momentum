import { test, expect } from '@playwright/test';

test.skip(process.env.EXPECT_TEST_APP !== 'true', 'Design Lab is only built for Test');

test('remaining icon choices are separate from the approved six', async ({ page }) => {
  await page.goto('/design-lab.html?concept=d');
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('button', { name: 'Explore Home, Chinese & Cooking', exact: true }).click();
  await expect(page.locator('.refinement-grid article')).toHaveCount(9);
  await expect(page.locator('.approved-icons svg')).toHaveCount(6);
  await page.locator('.icon-refinements').screenshot({ path: '/tmp/momentum-icon-options-round2.png', animations: 'disabled' });
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Hide new options', exact: true }).click();
  await expect(page.locator('.icon-refinements')).toBeHidden();
});

test('custom icon comparison switches only the sample interface', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-29T18:32:00Z') });
  await page.goto('/design-lab.html?concept=d');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.orbit-wordmark [data-orbit-icon="momentum"]')).toBeVisible();
  await page.getByRole('button', { name: 'Original icons', exact: true }).click();
  await expect(page.locator('.orbit [data-orbit-icon]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Orbit icons', exact: true }).click();
  await expect(page.locator('.orbit-dock [data-orbit-icon="chinese"]')).toBeVisible();
  await page.locator('.orbit').screenshot({ path: '/tmp/momentum-orbit-new-icons.png', animations: 'disabled' });
  await page.getByRole('button', { name: 'Compare icon sets', exact: true }).click();
  await expect(page.locator('.icon-board article')).toHaveCount(9);
  await page.locator('.icon-board').screenshot({ path: '/tmp/momentum-orbit-icon-board.png', animations: 'disabled' });
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Hide comparison', exact: true }).click();
  await expect(page.locator('.icon-board')).toBeHidden();
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
});

test('Orbit keeps the redesign interactive and isolated', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-29T18:32:00Z') });
  await page.goto('/design-lab.html?concept=d');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.getByRole('heading', { name: 'To Do', exact: true })).toBeVisible();
  await page.screenshot({ path: '/tmp/momentum-orbit-desktop.png', fullPage: true, animations: 'disabled' });
  await page.locator('.orbit').screenshot({ path: '/tmp/momentum-orbit.png', animations: 'disabled' });
  await page.getByRole('button', { name: 'Complete Read 10 pages', exact: true }).click();
  await expect(page.getByRole('status')).toHaveText('1 completed · +4 sample XP');
  await expect(page.locator('.orbit-xp-numbers')).toContainText('344');
  await page.getByRole('button', { name: 'View sample pillar levels' }).click();
  await expect(page.locator('#orbit-pillar-levels')).toBeVisible();
  await page.getByRole('button', { name: 'View sample pillar levels' }).click();
  await expect(page.locator('#orbit-pillar-levels')).toBeHidden();
  await page.getByRole('button', { name: 'Next sample quote' }).click();
  await expect(page.getByRole('blockquote')).toContainText('No act of kindness');
  await page.getByRole('button', { name: 'Save +', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Saved ✓', exact: true })).toBeVisible();
  const input = page.getByRole('textbox', { name: 'Add a sample task' });
  await input.fill('Newest sample');
  await input.press('Enter');
  await expect(page.locator('.orbit-task-name').first()).toHaveText('Newest sample');
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
  await page.reload();
  await expect(page.getByText('Newest sample', { exact: true })).toHaveCount(0);
  for (const width of [1440, 1024, 768, 375]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.screenshot({ path: '/tmp/momentum-orbit-mobile.png', fullPage: true, animations: 'disabled' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Complete Read 10 pages', exact: true }).focus();
  await expect(page.getByRole('button', { name: 'Complete Read 10 pages', exact: true })).toBeFocused();
});

test('three isolated concepts work at 125% and fit a narrow screen', async ({ page }) => {
  await page.goto('/design-lab.html');
  await page.evaluate(() => document.fonts.ready);
  for (const concept of ['A Precision', 'B Editorial', 'C Instrument']) {
    await page.getByRole('button', { name: concept, exact: true }).click();
    await expect(page.getByRole('heading', { name: 'To Do', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `/tmp/momentum-concept-${concept[0].toLowerCase()}.png`, fullPage: true, animations: 'disabled' });
  }
  await page.getByRole('button', { name: 'Complete Read 10 pages', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Reopen Read 10 pages', exact: true })).toBeVisible();
  await page.getByRole('textbox', { name: 'Add a sample task' }).fill('Preview only');
  await page.getByRole('textbox', { name: 'Add a sample task' }).press('Enter');
  await expect(page.getByText('Preview only', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Save +', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Saved ✓', exact: true })).toBeVisible();
  expect(await page.evaluate(async () => (await indexedDB.databases()).length)).toBe(0);
  await page.reload();
  await expect(page.getByText('Preview only', { exact: true })).toHaveCount(0);
  await page.setViewportSize({ width: 375, height: 812 });
  for (const concept of ['A Precision', 'B Editorial', 'C Instrument']) {
    await page.getByRole('button', { name: concept, exact: true }).click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'A Precision', exact: true }).focus();
  await expect(page.getByRole('button', { name: 'A Precision', exact: true })).toBeFocused();
});
test('half-hour bar ticks and resets at both boundaries', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-29T18:29:58Z') });
  await page.goto('/design-lab.html?concept=d');
  const bar = page.getByRole('progressbar', { name: 'Current half hour' });
  await expect(bar).toHaveAttribute('aria-valuenow', '1798');
  await page.clock.runFor(1000);
  await expect(bar).toHaveAttribute('aria-valuenow', '1799');
  await page.clock.runFor(1000);
  await expect(bar).toHaveAttribute('aria-valuenow', '0');
  await page.clock.setSystemTime(new Date('2026-11-29T18:59:59Z'));
  await page.clock.runFor(1000);
  await expect(bar).toHaveAttribute('aria-valuenow', '0');
});

