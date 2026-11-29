import { expect, test } from '@playwright/test';
import { HomePage } from '../src/pages/HomePage';

test.describe('Home page', () => {
  test('home page matches baseline', async ({ page }) => {
    const homePage = new HomePage(page);
    await homePage.freezeClock();
    await homePage.goto();

    await expect(page).toHaveScreenshot('home.png', { fullPage: true, mask: homePage.dynamicMasks });
  });
});
