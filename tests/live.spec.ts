import { expect, test } from '../src/fixtures/test';

test.describe('Live page', () => {
  test.beforeEach(async ({ livePage }) => {
    await livePage.freezeClock();
    await livePage.goto();
  });

  test('live page matches baseline', async ({ page, livePage }) => {
    await expect(page).toHaveScreenshot('live.png', { fullPage: true, mask: livePage.dynamicMasks });
  });

  test('stat cards match baseline', async ({ livePage }) => {
    await expect(livePage.statCards).toHaveScreenshot('live-stat-cards.png', { mask: livePage.dynamicMasks });
  });

  test('drop banner matches baseline', async ({ livePage }) => {
    await expect(livePage.dropBanner).toHaveScreenshot('live-drop-banner.png', { mask: livePage.dynamicMasks });
  });
});
