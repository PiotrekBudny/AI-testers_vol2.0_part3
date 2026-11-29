import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  readonly path = '/';

  get heading(): Locator {
    return this.page.getByRole('heading', { name: 'Discover Digital Art', level: 1 });
  }
}
