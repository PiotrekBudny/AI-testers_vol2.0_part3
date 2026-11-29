import {
  CONTEXT_DEFAULTS,
  FIXED_TIME,
  FONTS_DIR,
  GOOGLE_FONTS_CSS_URL,
  PROJECT_OPTIONS,
} from '../src/support/environment.mts';

const withDefaults = (options) => ({ ...options, ...CONTEXT_DEFAULTS });

console.log(
  JSON.stringify(
    {
      fixedTime: FIXED_TIME.toISOString(),
      fontsDir: FONTS_DIR.replaceAll('\\', '/'),
      googleFontsCssUrl: GOOGLE_FONTS_CSS_URL,
      projects: Object.fromEntries(Object.entries(PROJECT_OPTIONS).map(([name, o]) => [name, withDefaults(o)])),
    },
    null,
    2,
  ),
);
