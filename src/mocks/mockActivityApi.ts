import type { Page } from '@playwright/test';
import type { ActivityMock } from './activityMocks';

export async function mockActivityApi(page: Page, activities: ActivityMock[]): Promise<void> {
  await page.route('**/api/activity', (route) => route.fulfill({ json: activities }));
}
