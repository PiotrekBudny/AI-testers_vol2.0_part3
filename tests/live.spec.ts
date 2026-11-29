import { expect, test } from '@playwright/test';
import { LivePage } from '../src/pages/LivePage';

test.describe('Live page', () => {
  let livePage: LivePage;

  test.beforeEach(async ({ page }) => {
    livePage = new LivePage(page);
    await livePage.freezeClock();
    await livePage.goto();
  });

  test('live page matches baseline', async ({ page }) => {
    await expect(page).toHaveScreenshot('live.png', { fullPage: true, mask: livePage.dynamicMasks });
  });

  test('stat cards match baseline', async () => {
    await expect(livePage.statCards).toHaveScreenshot('live-stat-cards.png', { mask: livePage.dynamicMasks });
  });

  test('drop banner matches baseline', async () => {
    await expect(livePage.dropBanner).toHaveScreenshot('live-drop-banner.png', { mask: livePage.dynamicMasks });
  });
});
