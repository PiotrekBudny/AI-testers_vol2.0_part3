import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class PayoutsPage extends BasePage {
  readonly path = '/payouts';

  get main(): Locator {
    return this.page.getByRole('main');
  }

  get heading(): Locator {
    return this.main.getByRole('heading', { level: 1 });
  }

  get document(): Locator {
    return this.page.locator('html');
  }

  get englishPendingStatus(): Locator {
    return this.main.getByRole('paragraph').filter({ hasText: /^Pending clearance$/ });
  }

  get saveButton(): Locator {
    return this.main.getByTestId('payouts-submit');
  }

  exportButton(label: string): Locator {
    return this.main.getByRole('button', { name: label, exact: true });
  }

  async selectLanguage(label: string): Promise<void> {
    await this.page.getByRole('button', { name: label, exact: true }).click();
  }
}
