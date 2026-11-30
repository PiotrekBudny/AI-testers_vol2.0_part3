import type { Page } from '@playwright/test';
import type { InsightMock } from './insightMocks';

export async function mockInsightsApi(page: Page, insights: InsightMock[]): Promise<void> {
  await page.route('**/api/insights', (route) => route.fulfill({ json: insights }));
}
