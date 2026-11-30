import { expect, test } from '../src/fixtures/test';

test.describe('Studio page', () => {
  test.beforeEach(async ({ studioPage }) => {
    await studioPage.freezeClock();
    await studioPage.goto();
  });

  test('studio page matches baseline', async ({ page, studioPage }) => {
    await expect(page).toHaveScreenshot('studio.png', { fullPage: true, mask: studioPage.dynamicMasks });
  });

  test('kpi cards match baseline', async ({ studioPage }) => {
    await expect(studioPage.kpiCards).toHaveScreenshot('studio-kpi-cards.png', { mask: studioPage.dynamicMasks });
  });

  test('payout and clock panels match baseline', async ({ studioPage }) => {
    await expect(studioPage.timePanels).toHaveScreenshot('studio-time-panels.png');
  });
});
