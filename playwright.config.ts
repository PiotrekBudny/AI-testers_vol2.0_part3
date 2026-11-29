import { defineConfig } from '@playwright/test';
import { CONTEXT_DEFAULTS, LOCALE_PROJECT_OPTIONS, PROJECT_OPTIONS } from './src/support/environment.mjs';

const BASE_URL = process.env.BASE_URL ?? 'http://localhost:5173';
const LOCALE_SPEC = '**/*.locale.spec.ts';

const vrtProject = (name: keyof typeof PROJECT_OPTIONS) => ({
  name,
  outputDir: `./test-results/${name}`,
  testIgnore: LOCALE_SPEC,
  use: PROJECT_OPTIONS[name],
});

const localeProject = (name: keyof typeof LOCALE_PROJECT_OPTIONS) => ({
  name,
  outputDir: `./test-results/${name}`,
  testMatch: LOCALE_SPEC,
  grep: new RegExp(`@${name}(?=\\s|$)`),
  use: LOCALE_PROJECT_OPTIONS[name],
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

  projects: [
    vrtProject('desktop-light'),
    vrtProject('desktop-dark'),
    vrtProject('mobile-light'),
    localeProject('locale-en-US'),
    localeProject('locale-pl-PL'),
    localeProject('locale-de-DE'),
  ],
});
