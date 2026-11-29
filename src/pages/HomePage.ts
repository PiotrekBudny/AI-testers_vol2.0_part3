import { expect, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  readonly path = '/';

  static readonly FEATURED_COUNT = 3;

  get header(): Locator {
    return this.page.getByRole('banner');
  }

  get footer(): Locator {
    return this.page.getByRole('contentinfo');
  }

  get hero(): Locator {
    return this.page.getByTestId('hero-section');
  }

  get heading(): Locator {
    return this.hero.getByRole('heading', { level: 1 });
  }

  get liveCounter(): Locator {
    return this.page.getByTestId('live-counter');
  }

  get countdown(): Locator {
    return this.page.getByTestId('countdown-timer');
  }

  get featured(): Locator {
    return this.page.getByRole('region').filter({ has: this.page.getByRole('article') });
  }

  get artworkCards(): Locator {
    return this.featured.getByRole('article');
  }

  get artworkImages(): Locator {
    return this.artworkCards.locator('img');
  }

  get artworkPrices(): Locator {
    return this.artworkCards.locator('span.text-lg');
  }

  get testimonial(): Locator {
    return this.page.locator('blockquote:has([data-testid="testimonial-timestamp"])');
  }

  get testimonials(): Locator {
    return this.page.getByRole('region').filter({ has: this.testimonial });
  }

  get dynamicMasks(): Locator[] {
    return [this.liveCounter.locator(':scope > span:nth-of-type(2)'), this.artworkPrices];
  }

  override async waitForReady(): Promise<void> {
    await super.waitForReady();
    await expect(this.heading).toBeVisible();
    await expect(this.countdown).toBeVisible();
    await expect(this.testimonial).toBeVisible();
    await this.expectImagesLoaded(this.artworkImages, HomePage.FEATURED_COUNT);
  }
}
