import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { FONT_USER_AGENT, FONTS_DIR, GOOGLE_FONTS_CSS_URL } from '../src/support/environment.mts';

const stagingDir = `${FONTS_DIR}.download`;
const previousDir = `${FONTS_DIR}.previous`;

const restorePrevious = () => {
  if (!existsSync(FONTS_DIR) && existsSync(previousDir)) renameSync(previousDir, FONTS_DIR);
};

restorePrevious();
rmSync(stagingDir, { recursive: true, force: true });
mkdirSync(stagingDir, { recursive: true });

try {
  const cssResponse = await fetch(GOOGLE_FONTS_CSS_URL, { headers: { 'user-agent': FONT_USER_AGENT } });
  if (!cssResponse.ok) throw new Error(`Google Fonts CSS request failed: ${cssResponse.status}`);
  const css = await cssResponse.text();

  const fontUrls = [...new Set([...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((m) => m[1]))];
  if (fontUrls.length === 0) throw new Error('Google Fonts CSS contained no font URLs');
  for (const url of fontUrls) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Font download failed: ${url} ${response.status}`);
    writeFileSync(resolve(stagingDir, basename(new URL(url).pathname)), Buffer.from(await response.arrayBuffer()));
  }
  writeFileSync(resolve(stagingDir, 'google-fonts.css'), css);

  rmSync(previousDir, { recursive: true, force: true });
  if (existsSync(FONTS_DIR)) renameSync(FONTS_DIR, previousDir);
  renameSync(stagingDir, FONTS_DIR);
  console.log(`Vendored ${fontUrls.length} font files and google-fonts.css into fixtures/fonts/`);
} catch (error) {
  process.exitCode = 1;
  console.error(`Vendoring failed: ${error.message}`);
  try {
    restorePrevious();
    console.error('fixtures/fonts/ left unchanged');
  } catch (restoreError) {
    console.error(`Could not restore fixtures/fonts/, the old files are in ${previousDir}: ${restoreError.message}`);
  }
  rmSync(stagingDir, { recursive: true, force: true });
}

if (!process.exitCode) {
  try {
    rmSync(previousDir, { recursive: true, force: true });
  } catch (error) {
    console.warn(`Fonts updated, but the old copy at ${previousDir} could not be removed: ${error.message}`);
  }
}
