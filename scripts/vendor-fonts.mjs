import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { FONT_USER_AGENT, FONTS_DIR, GOOGLE_FONTS_CSS_URL } from '../src/support/environment.mts';

const stagingDir = `${FONTS_DIR}.download`;
const previousDir = `${FONTS_DIR}.previous`;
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
  rmSync(previousDir, { recursive: true, force: true });
  console.log(`Vendored ${fontUrls.length} font files and google-fonts.css into fixtures/fonts/`);
} catch (error) {
  rmSync(stagingDir, { recursive: true, force: true });
  console.error(`Vendoring failed, fixtures/fonts/ left unchanged: ${error.message}`);
  process.exitCode = 1;
}
