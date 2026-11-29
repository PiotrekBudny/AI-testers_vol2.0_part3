import { expect, test } from '@playwright/test';
import { HomePage } from '../src/pages/HomePage';

test.describe('Home page', () => {
  let homePage: HomePage;

  test.beforeEach(async ({ page }) => {
    homePage = new HomePage(page);
    await homePage.freezeClock();
    await homePage.goto();
  });

  test('home page matches baseline', async ({ page }) => {
    await expect(page).toHaveScreenshot('home.png', { fullPage: true, mask: homePage.dynamicMasks });
  });

  test('hero matches baseline', async () => {
    await expect(homePage.hero).toHaveScreenshot('home-hero.png', { mask: homePage.dynamicMasks });
  });

  test('featured artworks match baseline', async () => {
    await expect(homePage.featured).toHaveScreenshot('home-featured.png', { mask: homePage.dynamicMasks });
  });

  test('testimonials match baseline', async () => {
    await expect(homePage.testimonials).toHaveScreenshot('home-testimonials.png');
  });

  test('header matches baseline', async () => {
    await expect(homePage.header).toHaveScreenshot('home-header.png');
  });

  test('footer matches baseline', async () => {
    await expect(homePage.footer).toHaveScreenshot('home-footer.png');
  });
});
