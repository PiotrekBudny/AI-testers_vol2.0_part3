import type { Locator } from '@playwright/test';
import type { ArtworkMock } from '../mocks/artworkMocks';
import { BasePage } from './BasePage';

export class GalleryPage extends BasePage {
  readonly path = '/gallery';

  static readonly PAGE_SIZE = 6;

  get main(): Locator {
    return this.page.getByRole('main');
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
    return this.main.getByRole('navigation', { name: 'Pagination' }).getByRole('button', { name: 'Next' });
  }

  async mockArtworks(artworks: ArtworkMock[]): Promise<void> {
    await this.page.route('**/api/artworks', (route) => route.fulfill({ json: artworks }));
  }

  override async waitForReady(): Promise<void> {
    await super.waitForReady();
    await this.expectImagesLoaded(this.artworkImages, GalleryPage.PAGE_SIZE);
  }
}
