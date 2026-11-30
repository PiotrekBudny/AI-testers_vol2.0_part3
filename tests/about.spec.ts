import { expect, test } from '../src/fixtures/test';

test.describe('About page', () => {
  test.beforeEach(async ({ aboutPage }) => {
    await aboutPage.fixDate();
    await aboutPage.goto();
  });

  test('about page matches baseline', async ({ page }) => {
    await expect(page).toHaveScreenshot('about.png', { fullPage: true });
  });

  test('main landmark matches baseline', async ({ aboutPage }) => {
    await expect(aboutPage.main).toHaveScreenshot('about-main.png');
  });
});
