import { expect, test } from '@playwright/test';
import { AboutPage } from '../src/pages/AboutPage';

test.describe('About page', () => {
  test('about page matches baseline', async ({ page }) => {
    const aboutPage = new AboutPage(page);
    await aboutPage.fixDate();
    await aboutPage.goto();

    await expect(page).toHaveScreenshot('about.png', { fullPage: true });
  });
});
