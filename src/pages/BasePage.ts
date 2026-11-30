import { expect, type Locator, type Page } from '@playwright/test';
import { assertFontsPinned, FIXED_TIME, pinWebFonts } from '../support/environment.mjs';

export abstract class BasePage {
  static readonly FIXED_TIME = FIXED_TIME;

  abstract readonly path: string;

  private fontProblems: string[] | null = null;

  constructor(readonly page: Page) {}

  get document(): Locator {
    return this.page.locator('html');
  }

  get main(): Locator {
    return this.page.getByRole('main');
  }

  get footer(): Locator {
    return this.page.getByRole('contentinfo');
  }

  get heading(): Locator {
    return this.main.getByRole('heading', { level: 1 });
  }

  async freezeClock(time: Date = BasePage.FIXED_TIME): Promise<void> {
    await this.page.clock.install({ time });
    await this.page.clock.pauseAt(time);
  }

  async fixDate(time: Date = BasePage.FIXED_TIME): Promise<void> {
    await this.page.clock.setFixedTime(time);
  }

  async goto(): Promise<void> {
    this.fontProblems ??= await pinWebFonts(this.page);
    await this.page.goto(this.path);
    await this.waitForReady();
    assertFontsPinned(this.fontProblems);
  }

  async waitForReady(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
  }

  protected async expectImagesLoaded(images: Locator, count: number): Promise<void> {
    await expect(images).toHaveCount(count);
    for (const image of await images.all()) {
      await expect
        .poll(() => image.evaluate((img) => img instanceof HTMLImageElement && img.complete && img.naturalWidth > 0))
        .toBe(true);
    }
  }
}
