import { defineConfig, devices } from '@playwright/test';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173';

export default defineConfig({
  testDir: './tests',

  // Test execution artifacts (actual/diff screenshots, traces, videos) — NOT committed.
  outputDir: './test-results',

  // Baseline (expected) snapshots — committed to git.
  // Layout: baselines/<spec file>/<snapshot name>-<project>.png
  snapshotPathTemplate: '{testDir}/../baselines/{testFilePath}/{arg}-{projectName}{ext}',

  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
    // Machine-readable results (incl. expected/actual/diff attachment paths), read by scripts/vrt-results.mjs.
    ['json', { outputFile: 'test-results/results.json' }],
  ],

  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      // Zero tolerance: any differing pixel fails, and no per-pixel color leeway (default threshold is 0.2).
      maxDiffPixels: 0,
      threshold: 0,
    },
  },

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    viewport: { width: 1280, height: 720 },
    deviceScaleFactor: 1,
    locale: 'en-US',
    timezoneId: 'UTC',
    colorScheme: 'light',
  },

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 720 } },
    },
  ],
});
