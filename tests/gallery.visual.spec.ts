import { expect, test } from '@playwright/test';
import { GalleryPage } from '../src/pages/GalleryPage';

test('gallery main content matches its accessibility snapshot', { tag: '@aria' }, async ({ page }) => {
  const gallery = new GalleryPage(page);
  await gallery.goto();

  await expect(gallery.nextPage).toBeVisible();
  await expect(gallery.main).toMatchAriaSnapshot({ name: 'gallery.aria.yml' });
});
