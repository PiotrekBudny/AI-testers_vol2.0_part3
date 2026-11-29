import { expect, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class AboutPage extends BasePage {
  readonly path = '/about';

  /** Final values of the stats counters, in display order. */
  static readonly STAT_VALUES = ['127', '2,450', '890', '34'] as const;

  get heading(): Locator {
    return this.page.getByRole('heading', { name: 'About Pixelarium', level: 1 });
  }

  get stats(): Locator {
    return this.page.getByRole('region', { name: 'Statistics' });
  }

  get teamAvatars(): Locator {
    return this.page.getByRole('region', { name: 'Our Team' }).getByRole('img');
  }

  get contactForm(): Locator {
    return this.page.getByRole('form', { name: 'Contact Us' });
  }

  override async waitForReady(): Promise<void> {
    await super.waitForReady();
    await expect(this.heading).toBeVisible();

    // Team avatars are SVG files: wait until every one has loaded so the snapshot doesn't catch empty circles.
    await expect(this.teamAvatars).toHaveCount(4);
    for (const avatar of await this.teamAvatars.all()) {
      await expect(avatar).toHaveJSProperty('complete', true);
    }

    // Stats count up via JS after load (not stopped by `animations: 'disabled'`): wait for final values.
    for (const value of AboutPage.STAT_VALUES) {
      await expect(this.stats.getByText(value, { exact: true })).toBeVisible();
    }
  }
}
