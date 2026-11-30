import { expect, test } from '../src/fixtures/test';
import { createInsightCopy } from '../src/mocks/insightCopy';
import { createInsightMocks } from '../src/mocks/insightMocks';
import { mockInsightsApi } from '../src/mocks/mockInsightsApi';

const insights = createInsightMocks();
const english = createInsightCopy()['en-US'];

test.beforeEach(async ({ page, insightsPage }) => {
  await insightsPage.fixDate();
  await mockInsightsApi(page, insights);
  await insightsPage.goto();
});

test('insights page matches baseline', async ({ page, insightsPage }) => {
  await expect(insightsPage.heading).toHaveText(english.title);
  await expect(insightsPage.rows).toContainText(insights.map(({ title }) => title));
  await expect(insightsPage.job).toHaveText(new RegExp(`^${english.jobLabel}: [0-9A-F]+$`));
  await expect(page).toHaveScreenshot('insights.png', { fullPage: true, mask: insightsPage.dynamicMasks });
});

test.fixme('applying the 90 day range changes the reporting period', {
  annotation: { type: 'bug', description: 'The range select and Apply filters do nothing.' },
}, async ({ insightsPage }) => {
  await insightsPage.rangeSelect.selectOption({ index: 1 });
  await insightsPage.applyButton.click();
  await expect(insightsPage.period).not.toHaveText(english.period);
});
