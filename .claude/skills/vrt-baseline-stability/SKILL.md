---
name: vrt-baseline-stability
description: Judge whether a VRT spec's baselines are stable through serial and parallel repeat runs and a Playwright MCP timing probe, and return { stable, flaky_elements, recommendation }. Use for "check baseline stability", "is this baseline stable", "VRT spec flakiness check" or "verify baselines before commit", including a new or changed baseline. NOT for masking requests, analysing failed VRT runs, fixing flaky tests or updating baselines, thresholds or Page Objects.
---

# VRT baseline stability

Question to answer: **would this baseline keep passing on every future run, on a slower machine, on another
day?** One green run proves nothing. Judge from many runs plus a timing probe.

Input: a spec (e.g. `tests/live.spec.ts`), optionally one test or snapshot in it. No input → every spec in
`tests/`, one verdict per spec.

## 1. Read the test conditions

Read the spec and its page object in `src/pages/`. Note, per snapshot:

- target: full page (`fullPage`), viewport, or a locator (e.g. `livePage.dropBanner`)
- clock setup before `goto()` (`setFixedTime`, `install` + `pauseAt`, or none)
- masks passed to `toHaveScreenshot` (e.g. `livePage.dynamicMasks`)
- what `waitForReady()` waits for

Global config (`playwright.config.ts`): `en-US`, `UTC`, `deviceScaleFactor: 1`, `animations: 'disabled'`,
`caret: 'hide'`, zero tolerance (`maxDiffPixels: 0`, `threshold: 0`). Every spec runs in three projects, each
with its own baselines in `baselines/<project>/`:

`desktop-light` and `desktop-dark` (Desktop Chrome, 1280×720), `mobile-light` (Pixel 7: 412×839, mobile UA,
`isMobile`, `hasTouch`). The exact options come from `src/support/environment.mts`. Print them for the probe:

```
node scripts/print-project-options.mjs
```

It prints `projects.<name>` (the full context options, incl. user agent, locale and timezone), `fixedTime` and
`fontsDir`. Paste these into the probe. **Don't type viewports or user agents by hand**: a hand-written mobile
probe (wrong height, no Pixel 7 user agent) renders differently from the test and can report flakiness the
suite doesn't have.

The verdict covers all three projects. A spec is only stable if it is stable in every project.

If a snapshot has no baseline yet, create it first with
`npx playwright test <spec> --update-snapshots=missing` and say so in the answer.

## 2. Repeat runs (needs the app at http://localhost:5173)

Run the spec against its committed baselines, with no retries:

```
npx playwright test <spec> --repeat-each=10 --retries=0 --workers=1
npx playwright test <spec> --repeat-each=10 --retries=0
```

The first run is serial (timing as on a quiet machine). The second is parallel (CPU contention, like a busy
CI agent). Both run all three projects. Record passed/failed per test and project. For failures, run `node scripts/vrt-results.mjs` and look at the
diff images to see which elements differ.

The post-test hook will ask whether to analyse the diffs. The user asked for this stability check, so
treat that as a yes and continue here, without starting `vrt-analyze` separately.

## 3. Timing probe (catches what fast runs hide)

Runs often pass only because the screenshot is taken in the first second, before a timer ticks, a counter
re-rolls or a relative date changes. Reproduce the spec's conditions in Playwright MCP
(`browser_run_code_unsafe`) and compare state over time and across fresh contexts:

```js
async (page) => {
  const browser = page.context().browser();
  const sample = (p) => p.evaluate(() => {
    const els = [...document.querySelectorAll('main *')].filter((e) => e.offsetParent && (e.dataset.testid || (e.children.length === 0 && e.textContent.trim())));
    return els.map((e) => {
      const r = e.getBoundingClientRect();
      const id = e.closest('[data-testid]')?.dataset.testid ?? '';
      return { key: `${id}|${e.tagName}|${e.className}`, testid: e.dataset.testid ?? null, scope: id, text: e.textContent.replace(/\s+/g, ' ').trim().slice(0, 60), box: [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10).join(',') };
    });
  });
  const projectOptions = { /* paste projects.<name> from print-project-options.mjs */ };
  const FONTS_DIR = '<fontsDir from print-project-options.mjs>';
  const pinFonts = async (p) => {
    await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ path: `${FONTS_DIR}/google-fonts.css`, contentType: 'text/css' }));
    await p.route('https://fonts.gstatic.com/**', (r) =>
      r.fulfill({ path: `${FONTS_DIR}/${new URL(r.request().url()).pathname.split('/').pop()}`, contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' } }),
    );
  };
  const run = async () => {
    const ctx = await browser.newContext(projectOptions);
    const p = await ctx.newPage();
    await pinFonts(p);
    await p.goto('http://localhost:5173/<path>');
    await p.waitForLoadState('networkidle');
    const early = await sample(p);
    await p.waitForTimeout(6000);
    const late = await sample(p);
    await ctx.close();
    return { early, late };
  };
  return [await run(), await run()];
}
```

- Always pin the fonts like the tests do (`pinFonts`). Unpinned Google Fonts flip between font builds in fresh
  contexts (see CLAUDE.md) and would show up as false instability.
- Run the probe once per project, with that project's printed options. Mobile layouts stack,
  wrap and truncate differently, so a width change that is harmless on desktop can shift neighbours on mobile.
- Add the spec's clock setup before `goto` (e.g. `await p.clock.install({ time }); await p.clock.pauseAt(time);`).
  Use the same waits as `waitForReady()`.
- Compare **early vs late** (time-driven change) and **run 1 vs run 2** (per-load randomness). An element is
  unstable if its `text` or `box` differs.
- Remove elements covered by the spec's masks, **unless their `box` changes**. A masked element that changes
  size or position moves its neighbours, and a mask can't hide that.
- Elements outside the snapshot target (e.g. outside `dropBanner`) don't count for that snapshot.

## 4. Find out why each unstable element changes

| why                         | How to tell                                                                                   | Fix                                                           |
| --------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `Math.random`, not masked   | differs between fresh contexts under a frozen clock; identical with `Math.random = () => 0.5` | add to `mask`                                                 |
| clock not frozen            | changes early → late, identical across contexts, stops with `page.clock`                      | `page.clock.install` + `pauseAt` before `goto`, **not** a mask |
| relative date ("223d ago")  | depends on today's date; passes today, fails another day                                      | `page.clock` with a fixed time, **not** a mask                |
| masked element moves layout | masked element's `box` width changes, neighbours shift                                        | freeze timers (`pauseAt`) or mask the whole affected area     |
| late content                | fonts, images or data still loading on early samples                                          | wait for it in the page object's `waitForReady()`             |
| JS-driven animation         | values interpolate (count-up, carousel) despite `animations: 'disabled'`                      | wait for the final state in `waitForReady()`                  |
| rendering noise             | pixels differ with no element change in text or box (anti-aliasing, GPU blur)                 | mask that region narrowly, or ask the user about tolerance    |

Use the same checks as `vrt-mask-analysis` (frozen clock in two fresh contexts, stubbed `Math.random`) to
confirm the cause. Don't guess from the HTML alone.

## 5. Judge

`stable: true` only if **all** of these hold:

- every repeat run passed, serial and parallel
- the timing probe found no unstable element inside any snapshot target that isn't neutralised by the spec's
  clock or masks
- nothing in the snapshot depends on the real date or time

Otherwise `stable: false`. A suite that passes 20/20 can still be `false` when the probe shows it only passes
because of timing. Say that explicitly in `recommendation`.

## 6. Output

Return **only** this JSON (in a fenced `json` block), one per spec:

```json
{
  "stable": false,
  "flaky_elements": [
    { "selector": "page.getByTestId('studio-conversion')", "why": "Math.random, not in the mask" }
  ],
  "recommendation": "add studio-conversion to mask: []; leave studio-payout unmasked (page.clock)"
}
```

- `selector`: a Playwright locator, preferably `page.getByTestId('...')`, then test-id-scoped CSS, then a
  nameless role (see the locator priority in CLAUDE.md)
- `why`: short cause from the table in step 4, with the evidence and the affected projects (e.g.
  "Math.random, not in the mask: 427 vs 430 between loads; all projects" or "wraps to two lines; mobile-light only")
- `recommendation`: concrete next steps in one string: what to mask, what to freeze with `page.clock`
  instead, what to wait for. Also name what must **not** be masked. Mention the repeat-run counts.
- `stable: true` → `flaky_elements: []`

Write the strings in the language the user is writing in.

## 7. Save the JSON

Save exactly that JSON to `analysis-json/vrt-baseline-stability/<spec>-<timestamp>.json`:

- `<spec>`: spec file name without `.spec.ts` (`tests/live.spec.ts` → `live`)
- `<timestamp>`: now in UTC, filename-safe with milliseconds (e.g. `2026-11-29T16-05-12-345Z`):
  `node -e "console.log(new Date().toISOString().replace(/[:.]/g,'-'))"`

Check the file parses
(`node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" <file>`).
`analysis-json/` is git-ignored: never commit it. After the JSON, the only allowed text is one line:
`Saved: analysis-json/vrt-baseline-stability/<file>.json`

## Rules

- Never update existing baselines, loosen tolerance or edit specs in this skill. It only judges and recommends.
- Close every browser context you open.
