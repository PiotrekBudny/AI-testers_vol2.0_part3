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

  get pendingStatus(): Locator {
    return this.main.getByTestId('payouts-balance').locator('p:nth-of-type(3)');
  }

  get exportControl(): Locator {
    return this.main.getByTestId('payouts-export');
  }

  get dynamicMasks(): Locator[] {
    return [this.main.getByTestId('payouts-ref')];
  }

  get saveButton(): Locator {
    return this.main.getByTestId('payouts-submit');
  }

  async selectLanguage(label: string): Promise<void> {
    await this.page.getByRole('button', { name: label, exact: true }).click();
  }
}
