---
name: responsive-diff-analyzer
description: Compare a page's mobile-light snapshots with its desktop-light and desktop-dark snapshots, classify every difference as responsive behaviour or a bug using a measured layout audit and responsive WCAG 2.2 checks, and return { responsive_correct, issues }. Use for "check responsive behaviour", "compare mobile and desktop snapshots", "responsive bug check" or "check reflow at 320px". NOT for vision based dark mode audits, general WCAG audits unrelated to responsive layout, analysing failed VRT runs, fixing layout CSS, masking, thresholds or Page Objects.
---

# Responsive diff analyzer

Question to answer: **is every mobile vs desktop difference on this page intended responsive behaviour, or
is something broken?** Plus: does the page meet the WCAG 2.2 AA criteria that responsive layouts typically
break.

Input: a page or spec (`home` / `tests/home.spec.ts`, `about`, `live`, `studio`). No input → all pages, one
combined JSON. Page ↔ route comes from the page object's `path` (`HomePage.path = '/'`).

## 1. Collect the images

For each snapshot of the spec, take the image per project, preferring the newest:

- **actual** from the last run, if it exists and is newer than the baseline:
  `test-results/<project>/<test folder>/<name>-actual.png`
- otherwise the **baseline**: `baselines/<project>/<spec>/<name>.png`

Projects: `mobile-light` (Pixel 7, 412×839), `desktop-light` and `desktop-dark` (1280×720). If a snapshot is
missing in a project, say so in an issue `observation` (not a bug by itself).

## 2. Measure the layout (needs the app at http://localhost:5173)

```
node scripts/responsive-audit.mjs <page> [<page> ...]
```

Pass page names (`home`, `about`, `live`, `studio`), not `/routes`: Git Bash rewrites `/about` into a
Windows path. It renders each page with the tests' conditions (fixed date, vendored fonts, en-US, UTC) in
four viewports, `mobile`, `desktop-light`, `desktop-dark` and `reflow-320` (320×640, the WCAG 1.4.10 width),
and prints per viewport:

| field                   | meaning                                                                                       |
| ----------------------- | --------------------------------------------------------------------------------------------- |
| `horizontalScroll`      | document wider than the viewport                                                              |
| `overflowRoots`         | outermost elements sticking out of the viewport, not inside a scroll/clip container           |
| `overlaps`              | text/interactive elements whose boxes intersect (not ancestor/descendant)                     |
| `clipped`               | text containers cut off by `overflow: hidden/clip`; `intentionalTruncation` = ellipsis/line-clamp |
| `smallTargets`          | interactive elements under 44px; `below24`, `inline` (link in a sentence), `nearestTargetPx`  |
| `contrastFailures`      | text below 4.5:1 (3:1 for large text) on a solid background, with fg/bg colours               |
| `contrastUnverifiable`  | text over gradients/images: check these in the images by eye                                  |
| `imagesWithoutAlt`      | `<img>` without an `alt` attribute                                                            |
| `inventory`             | visible headings, test ids, nav link count, header buttons (e.g. "Open menu")                 |

The numbers are evidence, not verdicts. Confirm every candidate in the images (or with a Playwright MCP
screenshot of that viewport) before reporting it:

- `overlaps` between inline spans of the same wrapped sentence are a box artefact, not a visual overlap.
- Decorative overlays (badges, dots, icons inside buttons) can intersect text on purpose.

## 3. Compare mobile with desktop

**Required, don't skip:** open (Read) the `mobile-light`, `desktop-light` and `desktop-dark` image of every
snapshot of the page and compare them by eye, before writing any JSON. The audit measures; vision catches what
it can't: elements hidden or added between layouts, awkward or misaligned layouts, text cut off by images,
icons overlapping text, faint text on gradients.

| Check                                      | How                                                        |
| ------------------------------------------ | ---------------------------------------------------------- |
| horizontal scroll, overflow, target sizes  | measured (`responsive-audit.mjs`)                          |
| contrast on solid backgrounds              | measured (`contrastFailures`)                              |
| contrast on gradients/images               | measured from screenshot pixels (hide the text, sample the background behind each text box, compute the ratio), then confirmed by eye |
| layout differences, hidden/added elements  | vision (images) + `inventory`                              |
| content in collapsed menus                 | open the menu with Playwright MCP in the mobile viewport   |
| overlaps and clipping                      | measured candidates, confirmed by vision                   |

Compare the images with the `inventory` of each viewport. List every structural difference, then classify it.

### `responsive`: expected, never report as a bug

- navigation collapses into a hamburger / "Open menu" button, secondary controls (language switch) move into
  the menu
- multi-column grids reflow to one column, cards stack, side-by-side panels stack
- text wraps onto more lines, headings get smaller, spacing tightens
- decorative or duplicate content hidden on mobile, as long as nothing the user needs disappears
- dark theme colours on `desktop-dark` (compare its contrast separately)

### `bug`: report with a fix

| Problem                                   | Evidence                                                                 | WCAG                    | Default severity |
| ----------------------------------------- | ------------------------------------------------------------------------ | ----------------------- | ---------------- |
| horizontal scroll on mobile               | `horizontalScroll` / `overflowRoots` on `mobile`                         | 1.4.10 Reflow           | critical         |
| horizontal scroll only at 320px           | the same on `reflow-320`                                                 | 1.4.10 Reflow (AA)      | major            |
| overlapping elements                      | real visual overlap of text or controls in the image                     | 1.4.10 / 1.3.2          | major (critical if it hides content or blocks a control) |
| clipped content                           | `clipped` without `intentionalTruncation`, or truncation hiding essential info | 1.4.10 / 1.4.4    | major            |
| touch target too small                    | `below24` on mobile, not `inline`, `nearestTargetPx` < 24                 | 2.5.8 Target Size (AA)  | major            |
| touch target under 44px                   | primary action under 44×44 on mobile                                     | 2.5.5 (AAA, advisory)   | minor            |
| text contrast too low                     | `contrastFailures` (or visibly low contrast on a gradient)                | 1.4.3 Contrast (AA)     | major (minor if ratio ≥ 4.0 or the text is decorative) |
| content missing on mobile                 | needed content/control in the desktop inventory with no mobile equivalent (not in the menu either) | 1.3.1 / 2.4 | major |
| image without alt                         | `imagesWithoutAlt`                                                       | 1.1.1 Non-text Content  | minor            |

Severity is your judgement: raise it when the problem blocks a task, lower it for decorative elements.

## 4. Output

Return **only** this JSON (in a fenced `json` block):

```json
{
  "responsive_correct": true,
  "issues": [
    {
      "viewport": "mobile | desktop-light | desktop-dark",
      "severity": "critical | major | minor",
      "observation": "<what is visible>",
      "classification": "responsive | bug",
      "fix": "<specific CSS fix when it is a bug>"
    }
  ]
}
```

- `responsive_correct`: `true` only if no issue has `classification: "bug"`.
- List the notable `responsive` differences too (hamburger, stacking, reflow), so every difference is accounted
  for. Use `severity: "minor"` and `fix: ""` for them.
- `viewport`: where it is visible. Findings at 320px go under `mobile`, with "at 320px" in the observation. If
  the same bug appears in several viewports, give one entry per viewport.
- `observation`: start with the page and snapshot (`home (home-featured.png): ...`), name the element (test id
  or role), and give the evidence (measured size, ratio, colours).
- Group identical findings into one entry (e.g. "4 carousel dots, 10×10px"), not one per element.
- `fix`: concrete CSS for bugs, with the selector and the property, e.g. `.carousel-dot { min-width: 24px;
  min-height: 24px; }` or the Tailwind equivalent (`text-gray-400` → `text-gray-600`). Empty for `responsive`.
- Write the strings in the language the user is writing in.

## 5. Save the JSON

Save exactly that JSON to `analysis-json/responsive-diff-analyzer/<page>-<timestamp>.json` (`<page>` = page
name, or `all`; `<timestamp>`: `node -e "console.log(new Date().toISOString().replace(/[:.]/g,'-'))"`). Check it
parses (`node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" <file>`). `analysis-json/`
is git-ignored: never commit it. After the JSON, the only allowed text is one line:
`Saved: analysis-json/responsive-diff-analyzer/<file>.json`

## Rules

- Never change the app, specs or baselines in this skill. It analyses and recommends.
- Don't report expected responsive behaviour as a bug, and don't hide a real bug as "responsive".
