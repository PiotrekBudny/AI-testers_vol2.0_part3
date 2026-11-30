import type { Locator, Page } from '@playwright/test';

export class LanguagePicker {
  constructor(private readonly page: Page) {}

  get options(): Locator {
    return this.page.getByRole('banner').getByRole('group').getByRole('button');
  }

  async select(index: number): Promise<void> {
    await this.options.nth(index).click();
  }
}
