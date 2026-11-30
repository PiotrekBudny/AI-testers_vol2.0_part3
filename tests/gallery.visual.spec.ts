import { expect, test } from '../src/fixtures/test';
import { createArtworkMocks } from '../src/mocks/artworkMocks';
import { mockArtworksApi } from '../src/mocks/mockArtworksApi';

test('gallery main content matches its accessibility snapshot', { tag: '@aria' }, async ({ galleryPage }) => {
  await galleryPage.goto();

  await expect(galleryPage.nextPage).toHaveText('Next');
  await expect(galleryPage.main).toMatchAriaSnapshot({ name: 'gallery.aria.yml' });
});

test('gallery with artworks matches baseline', async ({ page, galleryPage, expectedCards }) => {
  const artworks = createArtworkMocks();
  await galleryPage.fixDate();
  await mockArtworksApi(page, artworks);
  await galleryPage.goto();

  await expect(galleryPage.artworkTitles).toHaveText(artworks.slice(0, expectedCards).map(({ title }) => title));
  await expect(page).toHaveScreenshot('gallery-artworks.png', { fullPage: true, threshold: 0.03 });
});
