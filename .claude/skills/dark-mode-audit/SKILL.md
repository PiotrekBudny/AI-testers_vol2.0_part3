---
name: dark-mode-audit
description: Audit a page's dark mode against WCAG AA by visually comparing its desktop-dark and desktop-light screenshots, estimating text contrast and checking icon and logo visibility, link distinguishability and focus rings, then return { wcag_aa_pass, violations } as a pre-check that is not proof of compliance. Use for "dark mode audit", "audit dark theme contrast", "dark mode accessibility pre-check" or "check dark mode focus rings". NOT for fixing dark mode styles, measured WCAG compliance checks, masking, thresholds or Page Objects.
---

# Dark mode audit (WCAG AA pre-check)

Audit dark mode against WCAG AA and compare it with the light variant. **You estimate contrast visually.**
This is a pre-check, **not** proof of compliance: for that use axe-core, Lighthouse or dedicated contrast
tools. Describe real differences between the screenshots, nothing you can't see.

Input: a page or spec (`home` / `tests/home.spec.ts`, `about`, `live`, `studio`). No input → all pages, one
combined JSON. Page ↔ route comes from the page object's `path`.

## 1. Collect the screenshots

For every snapshot of the spec, take the `desktop-dark` and the `desktop-light` image, preferring the newest:

- **actual** from the last run, if it exists and is newer than the baseline:
  `test-results/<project>/<test folder>/<name>-actual.png`
- otherwise the **baseline**: `baselines/<project>/<spec>/<name>.png`

Open (Read) both images of every snapshot and compare them side by side. Magenta boxes are VRT masks: skip
them, they hide random values, not styling.

## 2. Capture focus states (needs the app at http://localhost:5173)

Baselines never show focus. Capture it with Playwright MCP (`browser_run_code_unsafe`), once per theme:

```js
async (page) => {
  const browser = page.context().browser();
  const out = [];
  const projects = { /* paste projects['desktop-dark'] and projects['desktop-light'] from node scripts/print-project-options.mjs */ };
  const FONTS_DIR = '<fontsDir from print-project-options.mjs>';
  for (const colorScheme of ['dark', 'light']) {
    const ctx = await browser.newContext(projects[`desktop-${colorScheme}`]);
    const p = await ctx.newPage();
    await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ path: `${FONTS_DIR}/google-fonts.css`, contentType: 'text/css' }));
    await p.route('https://fonts.gstatic.com/**', (r) =>
      r.fulfill({ path: `${FONTS_DIR}/${new URL(r.request().url()).pathname.split('/').pop()}`, contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' } }),
    );
    await p.clock.setFixedTime(new Date('2026-01-15T10:00:00Z'));
    await p.goto('http://localhost:5173/<route>');
    await p.waitForLoadState('networkidle');
    for (let i = 0; i < 12; i++) {
      await p.keyboard.press('Tab');
      const info = await p.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        el.scrollIntoView({ block: 'center' });
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return { label: (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 30), tag: el.tagName, x: r.x, y: r.y, w: r.width, h: r.height, outline: `${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor}`, boxShadow: cs.boxShadow };
      });
      if (!info) continue;
      const pad = 12;
      await p.screenshot({ path: `test-results/mcp/focus-${colorScheme}-${i}.png`, clip: { x: Math.max(0, info.x - pad), y: Math.max(0, info.y - pad), width: info.w + pad * 2, height: info.h + pad * 2 } });
      out.push({ colorScheme, i, ...info });
    }
    await ctx.close();
  }
  return out;
}
```

Then open the `test-results/mcp/focus-dark-*.png` crops (and their light counterparts) and judge by eye whether
each focus indicator is clearly visible against its dark background. The `outline`/`boxShadow` values only help
explain what you see: an indicator can exist in CSS and still be invisible (e.g. a dark-blue ring on navy).

## 3. Check (in the dark screenshots, compared with light)

| Check                         | WCAG                       | Requirement                                                                                  |
| ----------------------------- | -------------------------- | -------------------------------------------------------------------------------------------- |
| text contrast                 | 1.4.3 Contrast (Minimum)   | ≥ 4.5:1 normal text, ≥ 3:1 large text (≥ 24px, or ≥ 18.66px bold)                             |
| UI components and icons       | 1.4.11 Non-text Contrast   | ≥ 3:1 for icons that carry meaning, input borders, button outlines, chips, toggles          |
| logo / brand                  | 1.4.3 (logotypes exempt)   | not a contrast failure, but report a logo that becomes hard to see on dark as `minor`        |
| link distinguishability       | 1.4.1 Use of Color         | links inside body text need a non-colour cue (underline, weight) or ≥ 3:1 against the surrounding text plus a cue on hover/focus. Nav/menu links are identified by position. |
| focus visible                 | 2.4.7 Focus Visible (AA)   | every focused control shows a clearly visible indicator on the dark background               |

How to estimate contrast by eye:

- Compare against known reference pairs: white on black 21:1, white on #767676 ≈ 4.5:1, #595959 on white ≈ 7:1,
  mid-gray text on a slightly lighter gray background ≈ 2:1.
- Give a range or an approximate value (`"~2:1"`, `"~3-3.5:1"`), never a precise-looking number like `3.27:1`.
- Look harder at the usual dark-mode failures: gray text that kept its light-mode shade, chips and badges, muted
  captions, placeholder text, disabled-looking but active controls, coloured links on dark surfaces, white
  buttons with brand-coloured labels, borders that disappear.

Compare with light for every finding and say in `element` whether it is **dark-only** (a dark-mode regression)
or **also in light** (a general problem that dark mode inherits).

## 4. Output

Return **only** this JSON (in a fenced `json` block):

```json
{
  "wcag_aa_pass": true,
  "violations": [
    {
      "element": "<element description>",
      "ratio_required": "4.5:1 | 3:1",
      "ratio_estimated": "<estimate>",
      "severity": "critical | major | minor",
      "fix": "<e.g. lighter text shade>"
    }
  ]
}
```

- `wcag_aa_pass`: `true` only if `violations` is empty.
- `element`: page and snapshot first, then the element (test id or role), the colours as seen, and dark-only vs
  also-in-light. E.g. `home (home-featured.png): category chips 'digital-art' etc., mid-gray text on a slightly
  lighter gray chip; dark-only (light: also low, see responsive-diff-analyzer)`.
- `ratio_required`: `"4.5:1"` or `"3:1"`. For link-distinguishability and focus findings that aren't about a
  ratio, use the relevant threshold (`"3:1"` for a focus indicator or link-vs-text contrast) and say so in
  `element`.
- `ratio_estimated`: your visual estimate (`"~2:1"`), or `"not visible"` for an invisible focus ring.
- `severity`: `critical` when text or a control is effectively unreadable/invisible (≲ 1.5:1, missing focus
  ring on a main control), `major` for clear failures of body text, links or controls, `minor` for borderline
  values (≈ 4:1 for normal text) or decorative/low-importance text.
- `fix`: concrete, e.g. `dark:text-gray-500 → dark:text-gray-300`, `add underline to inline links`,
  `focus-visible:ring-2 focus-visible:ring-white/80`.
- Group identical elements into one violation.
- Write the strings in the language the user is writing in.

After the JSON, always print this line, then the `Saved:` line:

> ⚠️ Contrast values are ESTIMATED by a vision model, do NOT use the output as proof of WCAG compliance.

## 5. Save the JSON

Save exactly that JSON to `analysis-json/dark-mode-audit/<page>-<timestamp>.json` (`<page>` = page name, or
`all`; `<timestamp>`: `node -e "console.log(new Date().toISOString().replace(/[:.]/g,'-'))"`). Check it parses
(`node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" <file>`). `analysis-json/` is
git-ignored: never commit it. Last line: `Saved: analysis-json/dark-mode-audit/<file>.json`

## Rules

- Estimates come from vision. Don't present them as measurements, and don't replace them with computed values
  in the output. For measured contrast, point to `responsive-diff-analyzer` / `scripts/responsive-audit.mjs`
  or axe-core.
- Never change the app, specs or baselines in this skill.
