import type { Page } from '@playwright/test';
import type { ArtworkMock } from './artworkMocks';

export async function mockArtworksApi(page: Page, artworks: ArtworkMock[]): Promise<void> {
  await page.route('**/api/artworks', (route) => route.fulfill({ json: artworks }));
}
