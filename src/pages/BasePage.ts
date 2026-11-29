import type { Page } from '@playwright/test';

export abstract class BasePage {
  static readonly FIXED_TIME = new Date('2026-01-15T10:00:00Z');

  abstract readonly path: string;

  constructor(readonly page: Page) {}

  async freezeClock(time: Date = BasePage.FIXED_TIME): Promise<void> {
    await this.page.clock.install({ time });
    await this.page.clock.pauseAt(time);
  }

  async fixDate(time: Date = BasePage.FIXED_TIME): Promise<void> {
    await this.page.clock.setFixedTime(time);
  }

  async goto(): Promise<void> {
    await this.page.goto(this.path);
    await this.waitForReady();
  }

  async waitForReady(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
  }
}
