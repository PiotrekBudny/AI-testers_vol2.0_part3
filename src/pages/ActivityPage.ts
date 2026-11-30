import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class ActivityPage extends BasePage {
  readonly path = '/activity';

  static readonly FEED_SIZE = 6;

  get feed(): Locator {
    return this.main.getByTestId('activity-feed');
  }

  get items(): Locator {
    return this.feed.getByTestId('activity-item');
  }

  get avatars(): Locator {
    return this.items.locator('img');
  }

  get dynamicMasks(): Locator[] {
    return [this.footer.getByRole('img')];
  }

  override async waitForReady(): Promise<void> {
    await super.waitForReady();
    await this.expectImagesLoaded(this.avatars, ActivityPage.FEED_SIZE);
  }
}
