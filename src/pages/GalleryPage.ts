import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class GalleryPage extends BasePage {
  readonly path = '/gallery';

  static readonly PAGE_SIZE = 6;

  constructor(
    page: Page,
    private readonly expectedCards: number = GalleryPage.PAGE_SIZE,
  ) {
    super(page);
  }

  get artworkCards(): Locator {
    return this.main.getByTestId('artwork-grid').getByRole('article');
  }

  get artworkTitles(): Locator {
    return this.artworkCards.getByRole('heading');
  }

  get artworkImages(): Locator {
    return this.artworkCards.locator('img');
  }

  get nextPage(): Locator {
    return this.main.getByRole('navigation').getByRole('button').last();
  }

  get emptyMessage(): Locator {
    return this.main.getByRole('paragraph');
  }

  override async waitForReady(): Promise<void> {
    await super.waitForReady();
    if (this.expectedCards === 0) {
      await expect(this.emptyMessage).toBeVisible();
    }
    await this.expectImagesLoaded(this.artworkImages, this.expectedCards);
  }
}
