import { defineConfig } from '@playwright/test';
import { CONTEXT_DEFAULTS, PROJECT_OPTIONS } from './src/support/environment.mjs';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173';

const vrtProject = (name: keyof typeof PROJECT_OPTIONS) => ({
  name,
  outputDir: `./test-results/${name}`,
  use: PROJECT_OPTIONS[name],
});

export default defineConfig({
  testDir: './tests',

  outputDir: './test-results',

  snapshotPathTemplate: '{testDir}/../baselines/{projectName}/{testFilePath}/{arg}{ext}',

  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,

  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['list'],
    ['json', { outputFile: 'test-results/results.json' }],
  ],

  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      maxDiffPixels: 0,
      threshold: 0,
    },
  },

  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    ...CONTEXT_DEFAULTS,
  },

  projects: [vrtProject('desktop-light'), vrtProject('desktop-dark'), vrtProject('mobile-light')],
});
