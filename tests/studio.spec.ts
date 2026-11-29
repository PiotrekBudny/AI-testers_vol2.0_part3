import { expect, test } from '@playwright/test';
import { StudioPage } from '../src/pages/StudioPage';

test.describe('Studio page', () => {
  let studioPage: StudioPage;

  test.beforeEach(async ({ page }) => {
    studioPage = new StudioPage(page);
    await studioPage.freezeClock();
    await studioPage.goto();
  });

  test('studio page matches baseline', async ({ page }) => {
    await expect(page).toHaveScreenshot('studio.png', { fullPage: true, mask: studioPage.dynamicMasks });
  });

  test('kpi cards match baseline', async () => {
    await expect(studioPage.kpiCards).toHaveScreenshot('studio-kpi-cards.png', { mask: studioPage.dynamicMasks });
  });

  test('payout and clock panels match baseline', async () => {
    await expect(studioPage.timePanels).toHaveScreenshot('studio-time-panels.png');
  });
});
