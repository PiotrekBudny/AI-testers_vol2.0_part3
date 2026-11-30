import type { Locator, Page } from '@playwright/test';

export class LiveWidgets {
  constructor(private readonly page: Page) {}

  get countdown(): Locator {
    return this.page.getByTestId('countdown-timer');
  }

  get liveCounter(): Locator {
    return this.page.getByTestId('live-counter');
  }

  get liveCounterValue(): Locator {
    return this.liveCounter.locator(':scope > span:nth-of-type(2)');
  }
}
