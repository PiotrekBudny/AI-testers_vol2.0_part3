import { existsSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { type BrowserContextOptions, devices, type Page } from '@playwright/test';

export const FIXED_TIME = new Date('2026-01-15T10:00:00Z');

export const GOOGLE_FONTS_CSS_URL =
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap';
export const FONT_USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const FONTS_SUBDIR = ['fixtures', 'fonts'] as const;

function findRepoRoot(start: string): string {
  for (let dir = start; ; dir = dirname(dir)) {
    if (existsSync(resolve(dir, 'playwright.config.ts'))) return dir;
    if (dirname(dir) === dir) return start;
  }
}

export const REPO_ROOT = findRepoRoot(process.cwd());
export const FONTS_DIR = resolve(REPO_ROOT, ...FONTS_SUBDIR);

const { defaultBrowserType: _desktopBrowser, ...desktopChrome } = devices['Desktop Chrome'];
const { defaultBrowserType: _mobileBrowser, ...pixel7 } = devices['Pixel 7'];

export const DESKTOP: BrowserContextOptions = {
  ...desktopChrome,
  viewport: { width: 1280, height: 720 },
  deviceScaleFactor: 1,
};
export const MOBILE: BrowserContextOptions = { ...pixel7, deviceScaleFactor: 1 };

export const PROJECT_OPTIONS: Record<'desktop-light' | 'desktop-dark' | 'mobile-light', BrowserContextOptions> = {
  'desktop-light': { ...DESKTOP, colorScheme: 'light' },
  'desktop-dark': { ...DESKTOP, colorScheme: 'dark' },
  'mobile-light': { ...MOBILE, colorScheme: 'light' },
};

export const LOCALE_PROJECT_OPTIONS = {
  'locale-en-US': { ...PROJECT_OPTIONS['desktop-light'], locale: 'en-US' },
  'locale-pl-PL': { ...PROJECT_OPTIONS['desktop-light'], locale: 'pl-PL' },
  'locale-de-DE': { ...PROJECT_OPTIONS['desktop-light'], locale: 'de-DE' },
} as const satisfies Record<string, BrowserContextOptions>;

export const CONTEXT_DEFAULTS: BrowserContextOptions = { locale: 'en-US', timezoneId: 'UTC' };

export async function pinWebFonts(page: Page): Promise<string[]> {
  const problems: string[] = [];
  await page.route('https://fonts.googleapis.com/**', (route) => {
    const url = route.request().url();
    if (url !== GOOGLE_FONTS_CSS_URL) {
      problems.push(`unexpected Google Fonts CSS request: ${url} (vendored: ${GOOGLE_FONTS_CSS_URL})`);
      return route.fulfill({ status: 500, body: 'font CSS not vendored' });
    }
    return route.fulfill({ path: resolve(FONTS_DIR, 'google-fonts.css'), contentType: 'text/css' });
  });
  await page.route('https://fonts.gstatic.com/**', (route) => {
    const url = route.request().url();
    const file = resolve(FONTS_DIR, basename(new URL(url).pathname));
    if (!existsSync(file)) {
      problems.push(`font file not vendored: ${url}`);
      return route.fulfill({ status: 404 });
    }
    return route.fulfill({ path: file, contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' } });
  });
  return problems;
}

export function assertFontsPinned(problems: string[]): void {
  if (problems.length > 0) {
    throw new Error(`Web fonts differ from fixtures/fonts/ (run npm run fonts:vendor):\n${problems.join('\n')}`);
  }
}
