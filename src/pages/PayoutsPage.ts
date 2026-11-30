import type { Locator } from '@playwright/test';
import { BasePage } from './BasePage';
import { LanguagePicker } from './components/LanguagePicker';

export class PayoutsPage extends BasePage {
  readonly path = '/payouts';

  readonly languagePicker = new LanguagePicker(this.page);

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
}
