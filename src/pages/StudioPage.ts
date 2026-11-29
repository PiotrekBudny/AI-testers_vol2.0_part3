import { expect, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class StudioPage extends BasePage {
  readonly path = '/studio';

  get dashboard(): Locator {
    return this.page.getByTestId('studio-dashboard');
  }

  get heading(): Locator {
    return this.dashboard.getByRole('heading', { level: 1 });
  }

  get pulse(): Locator {
    return this.page.getByTestId('studio-pulse');
  }

  get kpiCards(): Locator {
    return this.dashboard.locator('div:has(> [data-testid="studio-revenue"])');
  }

  get timePanels(): Locator {
    return this.dashboard.locator('div:has(> div > [data-testid="studio-payout"])');
  }

  get payout(): Locator {
    return this.page.getByTestId('studio-payout');
  }

  get clock(): Locator {
    return this.page.getByTestId('studio-clock');
  }

  get feed(): Locator {
    return this.page.getByTestId('studio-feed');
  }

  get dynamicMasks(): Locator[] {
    return [
      this.page.getByTestId('studio-session'),
      this.page.getByTestId('studio-revenue').locator('p:last-child'),
      this.page.getByTestId('studio-viewers').locator('p:last-child'),
      this.page.getByTestId('studio-conversion').locator('p:last-child'),
      this.feed,
      this.page.getByTestId('studio-topsale').locator('p:not(:first-child)'),
    ];
  }

  override async waitForReady(): Promise<void> {
    await super.waitForReady();
    await expect(this.dashboard).toBeVisible();
    await expect(this.pulse).toBeVisible();
    await expect(this.payout).toBeVisible();
    await expect(this.clock).toBeVisible();
    await expect(this.feed.getByRole('listitem').first()).toBeVisible();
  }
}
