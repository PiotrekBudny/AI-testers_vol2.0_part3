import { expect, test } from '../src/fixtures/test';
import { createActivityMocks } from '../src/mocks/activityMocks';
import { mockActivityApi } from '../src/mocks/mockActivityApi';

test('activity feed matches baseline', async ({ page, activityPage }) => {
  const activities = createActivityMocks();
  await activityPage.fixDate();
  await mockActivityApi(page, activities);
  await activityPage.goto();

  await expect(activityPage.items).toContainText(activities.map(({ artworkTitle }) => artworkTitle));
  await expect(page).toHaveScreenshot('activity.png', { fullPage: true, mask: activityPage.dynamicMasks });
});
