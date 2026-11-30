import { expect, test } from '@playwright/test';
import { createArtworkMocks } from '../src/mocks/artworkMocks';
import { GalleryPage } from '../src/pages/GalleryPage';

test('gallery main content matches its accessibility snapshot', { tag: '@aria' }, async ({ page }) => {
  const gallery = new GalleryPage(page);
  await gallery.goto();

  await expect(gallery.nextPage).toBeVisible();
  await expect(gallery.main).toMatchAriaSnapshot({ name: 'gallery.aria.yml' });
});

test('gallery with artworks matches baseline', async ({ page }) => {
  const artworks = createArtworkMocks();
  const gallery = new GalleryPage(page);
  await gallery.fixDate();
  await gallery.mockArtworks(artworks);
  await gallery.goto();

  await expect(gallery.artworkTitles).toHaveText(artworks.slice(0, GalleryPage.PAGE_SIZE).map(({ title }) => title));
  await expect(page).toHaveScreenshot('gallery-artworks.png', { fullPage: true });
});
