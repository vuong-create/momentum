import { test, expect } from '@playwright/test';

test('environment identity matches the build on Home and Finance', async ({ page, request }) => {
  const isTest = process.env.EXPECT_TEST_APP === 'true';
  for (const path of ['/', '/finance']) {
    await page.goto(path);
    await expect(page).toHaveTitle(isTest ? 'Momentum Test' : 'Momentum');
    await expect(page.getByRole('complementary', { name: 'Test environment' }))
      .toHaveCount(isTest ? 1 : 0);
    if (isTest) {
      await expect(page.getByText('TEST', { exact: true })).toBeVisible();
    }
  }
  const manifestPath = await page.locator('link[rel="manifest"]').getAttribute('href');
  const manifest = await (await request.get(manifestPath!)).json();
  expect(manifest.name).toBe(isTest ? 'Momentum Test' : 'Momentum');
});
