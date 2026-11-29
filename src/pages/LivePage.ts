import { expect, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class LivePage extends BasePage {
  readonly path = '/live';

  get board(): Locator {
    return this.page.getByTestId('live-board');
  }

  get heading(): Locator {
    return this.board.getByRole('heading', { level: 1 });
  }

  get livePulse(): Locator {
    return this.page.getByTestId('live-pulse');
  }

  get statCards(): Locator {
    return this.board.locator('div:has(> [data-testid="bid-ticker"])');
  }

  get dropBanner(): Locator {
    return this.board.locator(':scope > div:has([data-testid="countdown-timer"])');
  }

  get countdown(): Locator {
    return this.page.getByTestId('countdown-timer');
  }

  get dynamicMasks(): Locator[] {
    return [
      this.page.getByTestId('bid-ticker').locator('p:not(:first-child)'),
      this.page.getByTestId('online-now').locator('p:last-child'),
      this.page.getByTestId('server-latency').locator('p:last-child'),
      this.page.getByTestId('session-id').locator('p:last-child'),
      this.page.getByTestId('live-counter').locator(':scope > span:nth-of-type(2)'),
      this.page.getByTestId('floor-price').locator('p:last-child'),
    ];
  }

  override async waitForReady(): Promise<void> {
    await super.waitForReady();
    await expect(this.board).toBeVisible();
    await expect(this.livePulse).toBeVisible();
    await expect(this.countdown).toBeVisible();
  }
}
