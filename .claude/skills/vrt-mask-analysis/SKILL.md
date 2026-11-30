---
name: vrt-mask-analysis
description: Decide which dynamic elements of a Pixelarium page must, should or could be masked in a VRT snapshot, proving the cause with Playwright MCP experiments and returning verified selectors as must_mask, should_mask and nice_to_mask JSON. Use for "what should I mask", "VRT mask analysis", "which elements need masking" or "find dynamic values to mask". NOT for writing VRT tests or Page Objects, applying masks in code, mocking API data or thresholds.
---

# VRT mask analysis

Goal: decide what to mask on a page, **with masking as the last resort**. First stabilise with config
and clock, then mask only what's left. Return only the JSON in step 6.

Assumed test config (see `playwright.config.ts` and CLAUDE.md): `animations: 'disabled'`,
`caret: 'hide'`, and `page.clock` set up **before** `goto`.

## 1. Open the page through the UI

Use the Playwright MCP tools (server `playwright`, app at `http://localhost:5173`).

1. `browser_navigate` to `/`, then `browser_click` the nav link for the section (e.g. the "Live" tab to
   reach `/live`). Going through the UI checks that the route is reachable the way a user gets there.
2. Get the rendered HTML: `browser_evaluate` with `() => document.querySelector('main').outerHTML` and
   `filename: 'test-results/mcp/<page>-main.html'` (git-ignored). Use `document.body.outerHTML` if
   dynamic content sits outside `<main>`.
3. Read the HTML. List every element that looks dynamic (numbers, prices, IDs, times, "Xs ago",
   countdowns, counters, animated badges) with its `data-testid`, role and classes.

If the app isn't running or the page doesn't load, stop and say so. Don't guess from source code.

## 2. Prove WHY each element changes (don't judge from the HTML alone)

The HTML shows *what* is dynamic, not *why*. Use `browser_evaluate` / `browser_run_code_unsafe`:

1. **Sample over time:** read each element's text 3-4 times, about 2.5s apart. Which values change?
2. **Network:** list `performance.getEntriesByType('resource')`. Is there a real API or analytics call
   behind a value, or only static imports (i18n JSON, `src/data/*.json`)?
3. **Frozen clock, two fresh contexts:** in `browser_run_code_unsafe`, create 2 new contexts
   (`page.context().browser().newContext()`), call `p.clock.setFixedTime(FIXED)` (and/or
   `p.clock.install({ time: FIXED })`) **before** `goto`, then read values right after load and again
   about 3s later.
   - Same in both contexts, and frozen over time → clock-driven → **no mask** (`page.clock` handles it).
   - Different between contexts, or still changing over time under a frozen clock → random.
4. **Confirm randomness:** repeat step 3 with `p.addInitScript(() => { Math.random = () => 0.5; })`. If
   the values are now identical across contexts, the variation comes from `Math.random` → **must_mask**.
5. Values that never change in any run but come from catalogue/API data (prices, counts) → **should_mask**.

Close every extra context you create.

## 3. Classify

| bucket         | What goes in                                                                                                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `must_mask`    | Can't be stabilised any other way: `Math.random` values (random counters, tickers, session/request IDs), live API or analytics data, timestamps outside `page.clock`'s control |
| `should_mask`  | API/catalogue data that is usually constant in tests (prices, product counts). Mask **narrowly**: only the value element                                                            |
| `nice_to_mask` | Only real risks the config doesn't cover (e.g. `backdrop-filter` blur, GPU-dependent rendering at zero tolerance, externally loaded media)                                          |

**Never** propose masks for things the config already stabilises:

- CSS animations (e.g. `animate-ping` in a pulse badge): `animations: 'disabled'`
- hover/transition effects and the cursor: they don't appear without interaction. The text caret: `caret: 'hide'`
- time-based elements (`Date.now()` → countdowns, "updated Xs ago"): `page.clock` freezes them

**Trap:** `page.clock` freezes time but does **not** stop `Math.random()`. A random counter, ticker or
session ID is still `must_mask`, even when it updates on a timer. Separate "dynamic because random"
(mask) from "dynamic because of the clock" (clock, not mask).

## 4. Selectors

Priority: `data-testid` > role > CSS class. Mask the **value** element, not the whole card, so labels and
layout stay under test: e.g. `[data-testid="online-now"] p.font-mono`, scoping by test id first. A CSS
selector list (`a, b`) is fine when one element has several random parts (price + lot number).

## 5. Verify every selector on the live page

Run every selector with `document.querySelectorAll` and check that the count is ≥ 1 and that it matches
exactly the intended value elements (print their `innerText`). Fix or drop any that don't match.

Masks apply in all three projects (`desktop-light`, `desktop-dark`, `mobile-light`). Check the selectors in the
`mobile-light` context too: mobile layouts can hide, duplicate or restructure elements. Get the exact context
options (Pixel 7: 412×839, mobile user agent) from `node scripts/print-project-options.mjs`; don't type them by
hand.

### 5b. Verify the masks visually (required, don't skip)

A selector can match the right element and still mask the wrong area: a block element spans the full card
width, a mask on a parent hides static labels, an inline value wraps on mobile. Take a masked screenshot per
project with Playwright MCP (`browser_run_code_unsafe`), using all `must_mask` and `should_mask` selectors and
the clock setup the test will use:

```js
async (page) => {
  const browser = page.context().browser();
  const masks = ['<must_mask selector>', '<should_mask selector>'];
  const projects = { /* paste "projects" from node scripts/print-project-options.mjs */ };
  const FONTS_DIR = '<fontsDir from print-project-options.mjs>';
  for (const [name, options] of Object.entries(projects)) {
    const ctx = await browser.newContext(options);
    const p = await ctx.newPage();
    await p.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ path: `${FONTS_DIR}/google-fonts.css`, contentType: 'text/css' }));
    await p.route('https://fonts.gstatic.com/**', (r) =>
      r.fulfill({ path: `${FONTS_DIR}/${new URL(r.request().url()).pathname.split('/').pop()}`, contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' } }),
    );
    await p.clock.install({ time: new Date('2026-01-15T10:00:00Z') });
    await p.clock.pauseAt(new Date('2026-01-15T10:00:00Z'));
    await p.goto('http://localhost:5173/<route>');
    await p.waitForLoadState('networkidle');
    await p.screenshot({
      path: `test-results/mcp/masks-<page>-${name}.png`,
      fullPage: true,
      animations: 'disabled',
      caret: 'hide',
      mask: masks.map((s) => p.locator(s)),
    });
    await ctx.close();
  }
}
```

Use `fixDate()`-style `p.clock.setFixedTime(...)` instead of `install` + `pauseAt` when the page needs running
timers (see CLAUDE.md, e.g. `/about`). Then open (Read) all three `test-results/mcp/masks-<page>-*.png` and
check by eye:

- every magenta box sits **exactly** over a dynamic value, and over nothing else
- no static label, heading, icon or layout element is hidden by a mask (mask narrower if it is)
- no dynamic value is left uncovered (compare with the elements you classified in step 3)
- on `mobile-light`, the boxes still follow the stacked/reflowed layout and don't cover neighbouring content
- clock-driven elements (countdowns, "Xs ago") are **not** masked and show their frozen value

Fix and re-check any selector that fails, before writing the JSON.

## 6. Output

Return **only** this JSON (no prose around it, except the `Saved:` line from step 7), one entry per selector:

```json
{
  "must_mask": [{ "selector": "", "reason": "" }],
  "should_mask": [{ "selector": "", "reason": "" }],
  "nice_to_mask": [{ "selector": "", "reason": "" }]
}
```

Each `reason` names the evidence (e.g. "differs between two loads under a frozen clock; identical with
Math.random stubbed"). Empty buckets stay as `[]`.

## 7. Save the JSON

Save exactly the JSON from step 6 (valid JSON, no comments) to
`analysis-json/vrt-mask-analysis/<page>-<timestamp>.json`:

- `<page>`: the route as a slug (`/live` → `live`, `/` → `home`, `/artwork/art-001` → `artwork-art-001`)
- `<timestamp>`: now in UTC, filename-safe with milliseconds, e.g. `2026-11-29T16-05-12-345Z`
  (`node -e "console.log(new Date().toISOString().replace(/[:.]/g,'-'))"`)

Use the Write tool, then check the file parses:
`node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" <file>`.
`analysis-json/` is git-ignored: never commit it or force-add it.

The only text allowed after the JSON is one line: `Saved: analysis-json/vrt-mask-analysis/<file>.json`

## Using the result in a test

In this project masks go in the page object (a getter returning `Locator[]`, e.g. `LivePage.dynamicMasks`)
and are passed from the spec: `toHaveScreenshot('live.png', { mask: livePage.dynamicMasks })`. Set the
clock in the spec before `goto()`.
