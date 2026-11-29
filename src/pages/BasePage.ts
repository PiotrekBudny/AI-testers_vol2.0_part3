import type { Page } from '@playwright/test';

/**
 * Base class for all page objects.
 *
 * Each page declares its own route in `path` (relative to `baseURL`, e.g. '/about').
 * `goto()` lives here, so navigation and "ready for a snapshot" waiting work the same way on every page.
 */
export abstract class BasePage {
  /** Route of the page, relative to `baseURL`. */
  abstract readonly path: string;

  constructor(readonly page: Page) {}

  /** Navigate to this page's `path` and wait until it's stable enough for a snapshot. */
  async goto(): Promise<void> {
    await this.page.goto(this.path);
    await this.waitForReady();
  }

  /**
   * Wait until the page is visually stable. Override in subclasses to add page-specific waits
   * (call `super.waitForReady()` first).
   */
  async waitForReady(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
  }
}
