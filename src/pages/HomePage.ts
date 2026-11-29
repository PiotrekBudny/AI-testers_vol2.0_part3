import { expect, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  readonly path = '/';

  get hero(): Locator {
    return this.page.getByTestId('hero-section');
  }

  get heading(): Locator {
    return this.hero.getByRole('heading', { level: 1 });
  }

  get countdown(): Locator {
    return this.page.getByTestId('countdown-timer');
  }

  get testimonial(): Locator {
    return this.page.locator('blockquote:has([data-testid="testimonial-timestamp"])');
  }

  get dynamicMasks(): Locator[] {
    return [this.page.getByTestId('live-counter').locator(':scope > span:nth-of-type(2)')];
  }

  override async waitForReady(): Promise<void> {
    await super.waitForReady();
    await expect(this.heading).toBeVisible();
    await expect(this.countdown).toBeVisible();
    await expect(this.testimonial).toBeVisible();
  }
}
