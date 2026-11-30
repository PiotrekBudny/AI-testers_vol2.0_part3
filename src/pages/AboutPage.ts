import { expect, type Locator, type Page } from '@playwright/test';
import { type AboutContent, createAboutContent } from '../mocks/aboutContent';
import { BasePage } from './BasePage';

export class AboutPage extends BasePage {
  readonly path = '/about';

  static readonly TEAM_SIZE = 4;

  constructor(
    page: Page,
    private readonly content: AboutContent = createAboutContent(),
  ) {
    super(page);
  }

  get stats(): Locator {
    return this.page.getByRole('region').nth(1);
  }

  get statValues(): Locator {
    return this.stats.locator('p:first-child:has(+ p)');
  }

  get teamCards(): Locator {
    return this.page.getByRole('article');
  }

  get teamAvatars(): Locator {
    return this.teamCards.getByRole('img');
  }

  override async waitForReady(): Promise<void> {
    await super.waitForReady();
    await expect(this.heading).toHaveText(this.content.heading);
    await this.expectImagesLoaded(this.teamAvatars, AboutPage.TEAM_SIZE);
    await expect(this.statValues).toHaveText(this.content.statValues);
  }
}
