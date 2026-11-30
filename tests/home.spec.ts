import { expect, test } from '../src/fixtures/test';

test.describe('Home page', () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.freezeClock();
    await homePage.goto();
  });

  test('home page matches baseline', async ({ page, homePage }) => {
    await expect(page).toHaveScreenshot('home.png', { fullPage: true, mask: homePage.dynamicMasks });
  });

  test('hero matches baseline', async ({ homePage }) => {
    await expect(homePage.hero).toHaveScreenshot('home-hero.png', { mask: homePage.dynamicMasks });
  });

  test('featured artworks match baseline', async ({ homePage }) => {
    await expect(homePage.featured).toHaveScreenshot('home-featured.png', { mask: homePage.dynamicMasks });
  });

  test('testimonials match baseline', async ({ homePage }) => {
    await expect(homePage.testimonials).toHaveScreenshot('home-testimonials.png');
  });

  test('header matches baseline', async ({ homePage }) => {
    await expect(homePage.header).toHaveScreenshot('home-header.png');
  });

  test('footer matches baseline', async ({ homePage }) => {
    await expect(homePage.footer).toHaveScreenshot('home-footer.png');
  });
});
