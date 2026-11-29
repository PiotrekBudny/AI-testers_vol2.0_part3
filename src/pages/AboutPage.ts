import { expect, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class AboutPage extends BasePage {
  readonly path = '/about';

  static readonly HEADING_TEXT = 'About Pixelarium';
  static readonly STAT_VALUES = ['127', '2,450', '890', '34'] as const;
  static readonly TEAM_SIZE = 4;

  get heading(): Locator {
    return this.page.getByRole('heading', { level: 1 });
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

  get contactForm(): Locator {
    return this.page.getByRole('form');
  }

  get mapPlaceholder(): Locator {
    return this.page.getByTestId('map-placeholder');
  }

  override async waitForReady(): Promise<void> {
    await super.waitForReady();
    await expect(this.heading).toHaveText(AboutPage.HEADING_TEXT);
    await expect(this.teamAvatars).toHaveCount(AboutPage.TEAM_SIZE);
    for (const avatar of await this.teamAvatars.all()) {
      await expect(avatar).toHaveJSProperty('complete', true);
    }
    await expect(this.statValues).toHaveText(AboutPage.STAT_VALUES);
  }
}
