import { test, expect } from '@playwright/test';

// Temporary smoke test — will be refactored to Page Object + fixtures once the pattern is agreed.
test.describe('Pixelarium smoke', () => {
  test('home page matches baseline', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveScreenshot('home.png', { fullPage: true });
  });
});
