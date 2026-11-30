---
name: vrt-analyze
description: Analyse the failed screenshot snapshots from the last Playwright run by comparing baseline, actual and diff images, and rate each with severity, action, root cause and recommendation. Use for "analyse the VRT results", "analyse the screenshot diffs", "rate the visual failures" or "VRT failure verdict", and when the user says yes to the offer to analyse a test run. NOT for masking requests, choosing or changing thresholds, fixing failed tests or updating baselines, flakiness checks across repeated runs, or Page Objects.
---

# VRT results analysis

Analyse every failed snapshot from the **last** Playwright run and give a verdict per snapshot.

## 1. Collect the failures

```
node scripts/vrt-results.mjs
```

It prints JSON from `test-results/results.json`: one entry per unexpectedly failed test, and per snapshot
the exact `diffPixels` and the `baseline`, `actual` and `diff` image paths. Check `writtenAt`: if the
results are older than the run you're discussing, say so. Exit code 2 means there's no run yet: tell the
user to run the tests first. Exit code 3 means the results file is unreadable (interrupted run): ask the
user to rerun.

Rate only `kind: "visual"` failures. List the others separately, without severity or action:

- `missing-baseline`: a new snapshot without a baseline. Nothing to compare. Point to `npm run test:update`
  (after the user checks the actual image).
- `non-visual`: timeouts, locator or assertion errors. Give the error message.

## 2. Look at the images (all three, for every snapshot)

Read the `diff` image first (red/yellow pixels show where the images differ), then `baseline` and
`actual` to see **what** changed there. Don't judge from the pixel count alone: 200 px can be a changed
price (major), and 20 000 px can be a 1 px layout shift (minor).

For each snapshot, work out:

- **What** changed (text, number, color, spacing, image, element missing or added, layout shift)
- **Where** (which section or component, using the page objects in `src/pages/` for names)
- **Why it likely happened**: a deliberate change, a regression, dynamic content that isn't masked
  (dates, counters, random data), or rendering noise (anti-aliasing, font hinting, subpixel)

## 3. Rate it

| severity   | Meaning                                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------------------------- |
| `critical` | Broken page: missing or overlapping sections, broken layout, error state, blank or unstyled content                   |
| `major`    | Clearly visible, likely unintended change to content or design: wrong text or numbers, changed colors, moved elements |
| `minor`    | Small visual change that could well be intended: slight spacing, a font-weight or shade tweak, a 1-2 px shift         |
| `noise`    | Not a real UI change: anti-aliasing or subpixel differences, or unmasked dynamic content (time, counters)             |

| action   | When                                                                                                 |
| -------- | ---------------------------------------------------------------------------------------------------- |
| `block`  | Shouldn't be merged as-is: a regression to fix. Usually `critical`, or `major` that looks unintended |
| `review` | A human has to decide whether it's intended. If yes, update the baseline                             |
| `accept` | Safe to accept: update the baseline (expected change), or stabilise the test (mask/wait) if noise    |

Severity and action are your judgement, not a fixed mapping. Explain it in the reason.

## 4. Find the root cause

Go from symptom to cause. "The cards moved" is a symptom. "The Our Team grid wraps to 3 columns, so the
4th card drops to a new row and pushes everything below it down" is a root cause.

- **Isolate the first change.** In a full-page snapshot, a change high up shifts everything under it, and
  the diff turns red from there to the bottom. Find the topmost real change and explain what follows from it.
- **Classify the cause:** layout/CSS (grid, spacing, size, wrapping), styling (color, font, border),
  content/data (text, numbers, missing items), asset (image or icon missing or changed), unmasked dynamic
  content (time, counters, random data), test stability (screenshot taken before the page settled: compare
  with the `waitForReady()` of the page object), or environment (fonts, OS or browser rendering).
- **Confirm it if you can.** When the app is running, open the page with the Playwright MCP tools and check
  the DOM and computed styles of the affected element (`browser_evaluate` with `getComputedStyle`). Look at
  `git log`/`git diff` for recent changes to specs, page objects, config or baselines.
- **Be honest about certainty.** If you only infer the cause from the images, say "likely" and name the
  evidence. If you confirmed it in the DOM or the code, say so.

## 5. Present the results

Per failed snapshot, give the verdict **in exactly this JSON format**, in one fenced `json` block, keyed by
`<project> › <spec> › <snapshot>`. The same snapshot exists once per project (`desktop-light`, `desktop-dark`,
`mobile-light`). When it fails in several projects for the same reason, give each its own entry and say so in
the root cause:

```json
{
  "desktop-light › about.spec.ts › about.png": {
    "severity": "critical",
    "action": "block",
    "root_cause": "The 'Our Team' grid renders 3 columns instead of 4, so the 4th card (Clara Fischer) wraps to a new row and pushes the Contact section down ~280px. Confirmed: computed grid-template-columns has 3 tracks.",
    "recommendation": "Restore the 4-column grid on the team list (md:grid-cols-4) in the app. Don't update the baseline: this is a regression."
  }
}
```

- `severity`: `critical | major | minor | noise`
- `action`: `block | review | accept`
- `root_cause`: one or two sentences: the underlying cause, the evidence, and whether it's confirmed or inferred
- `recommendation`: the concrete next step, who does it and where:
  - `block`: what to fix, and where (app component or style, or the test)
  - `review`: what the user has to confirm, and what to do in each case
  - `accept`: `npm run test:update` for an expected change, or the exact element to `mask` or wait for
    (in which page object's `waitForReady()`) if it's noise

Under the JSON block, give one short paragraph per snapshot with the visual evidence: what changed, where (and
the image paths), and why you rated severity and action that way.

List non-visual failures after that, with their error message.

## 6. Save the JSON

Save the verdict JSON (exactly the object you presented, valid JSON, no comments) to
`analysis-json/vrt-analyze/<runAt>.json`. `<runAt>` is the analysed run's `runAt` from
`vrt-results.mjs`, made filename-safe: `2026-11-29T15:43:29.535Z` → `2026-11-29T15-43-29-535Z` (keep the milliseconds, so two runs in the same second don't overwrite each other). A rerun
analysis of the same run overwrites its file.

- Use the Write tool, then check the file parses:
  `node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" <file>`
- `analysis-json/` is git-ignored: never commit it or force-add it.
- End your answer with one line: `Saved: analysis-json/vrt-analyze/<file>.json`

## Rules

- Never update baselines (`npm run test:update`, `--update-snapshots`) unless the user asks.
- Don't loosen tolerances to make a failure go away (see CLAUDE.md): mask or wait instead.
- Give image paths relative to the repo root, so the user can open them.
