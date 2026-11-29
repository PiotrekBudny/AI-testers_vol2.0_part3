import { expect, test } from '@playwright/test';
import { AboutPage } from '../src/pages/AboutPage';

test.describe('About page', () => {
  let aboutPage: AboutPage;

  test.beforeEach(async ({ page }) => {
    aboutPage = new AboutPage(page);
    await aboutPage.fixDate();
    await aboutPage.goto();
  });

  test('about page matches baseline', async ({ page }) => {
    await expect(page).toHaveScreenshot('about.png', { fullPage: true });
  });

  test('main landmark matches baseline', async () => {
    await expect(aboutPage.main).toHaveScreenshot('about-main.png');
  });
});
