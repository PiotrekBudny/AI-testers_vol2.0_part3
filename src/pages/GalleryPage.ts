import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class GalleryPage extends BasePage {
  readonly path = '/gallery';

  get main(): Locator {
    return this.page.getByRole('main');
  }

  get nextPage(): Locator {
    return this.main.getByRole('navigation', { name: 'Pagination' }).getByRole('button', { name: 'Next' });
  }
}
