import { test as base } from '@playwright/test';
import { AboutPage } from '../pages/AboutPage';
import { ActivityPage } from '../pages/ActivityPage';
import { GalleryPage } from '../pages/GalleryPage';
import { HomePage } from '../pages/HomePage';
import { InsightsPage } from '../pages/InsightsPage';
import { LivePage } from '../pages/LivePage';
import { PayoutsPage } from '../pages/PayoutsPage';
import { StudioPage } from '../pages/StudioPage';

interface PageObjectOptions {
  expectedCards: number;
}

interface PageObjects {
  aboutPage: AboutPage;
  activityPage: ActivityPage;
  galleryPage: GalleryPage;
  homePage: HomePage;
  insightsPage: InsightsPage;
  livePage: LivePage;
  payoutsPage: PayoutsPage;
  studioPage: StudioPage;
}

export const test = base.extend<PageObjects & PageObjectOptions>({
  expectedCards: [GalleryPage.PAGE_SIZE, { option: true }],
  aboutPage: async ({ page }, use) => {
    await use(new AboutPage(page));
  },
  activityPage: async ({ page }, use) => {
    await use(new ActivityPage(page));
  },
  galleryPage: async ({ page, expectedCards }, use) => {
    await use(new GalleryPage(page, expectedCards));
  },
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  insightsPage: async ({ page }, use) => {
    await use(new InsightsPage(page));
  },
  livePage: async ({ page }, use) => {
    await use(new LivePage(page));
  },
  payoutsPage: async ({ page }, use) => {
    await use(new PayoutsPage(page));
  },
  studioPage: async ({ page }, use) => {
    await use(new StudioPage(page));
  },
});

export { expect } from '@playwright/test';
