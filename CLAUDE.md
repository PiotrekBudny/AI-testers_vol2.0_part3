# Pixelarium VRT — Project Standards

Visual regression testing (VRT) suite for the **Pixelarium** app, built with Playwright + TypeScript.

> **Living document.** This file MUST be updated in the same change whenever project structure,
> conventions, config, scripts, or standards change. If a change makes anything here inaccurate,
> fix this file before considering the change done. Log notable changes in the Changelog below.

## App under test

- URL: `http://localhost:5173/` (Vite dev server, started separately — not managed by this repo)
- Override with env var `BASE_URL`.
- Tests use relative paths (`page.goto('/')`) — never hardcode the host.

## Tech stack

- `@playwright/test` (TypeScript), Node 24+
- Browser: Chromium only. Standard specs run in these three projects:

  | Project         | Device                                      | Viewport | Color scheme |
  | --------------- | ------------------------------------------- | -------- | ------------ |
  | `desktop-light` | Desktop Chrome                              | 1280×720 | light        |
  | `desktop-dark`  | Desktop Chrome                              | 1280×720 | dark         |
  | `mobile-light`  | Pixel 7 (`isMobile`, `hasTouch`, mobile UA) | 412×839  | light        |
  - All projects use `deviceScaleFactor: 1` (mobile too) to keep baselines small and comparable. Screenshots use
    `scale: 'css'`.
  - The app follows `prefers-color-scheme`: with `colorScheme: 'dark'` it sets `html.dark` itself, so no toggle
    click is needed.
  - Run one project with `npx playwright test --project=mobile-light`.
- Locale-specific specs use `*.locale.spec.ts` and tag each test with its project name, such as `@locale-pl-PL`.
  `locale-en-US`, `locale-pl-PL`, and `locale-de-DE` use the desktop-light profile with their own browser locale.
  Payouts also selects the app language through its visible language picker.
  Run them together with `npx playwright test payouts`.
- Payouts tracks the known Export keyboard defect, document language mismatch and untranslated German status
  in separate `test.fixme` cases with `bug` annotations. Its other locale checks run normally, including the
  full-page screenshot.
  - Payouts uses `fixDate()` (payout date and footer year follow the clock) and masks only the reference
    (`Math.random`) through `PayoutsPage.dynamicMasks`.
  - Export presence and the localized pending status are asserted by test id, apart from the ARIA snapshot.
    The ARIA YAML covers the balance block and recipient values. German matches the status as any paragraph.
  - The German screenshot baseline shows two app defects: the English status and a truncated Save label.
- Insights (`/insights`, no link in the UI) has `insights.spec.ts` (three standard projects) and
  `insights.locale.spec.ts` (three locales).
  - `/api/insights` returns random counts, so every test mocks it with `createInsightMocks()` through
    `mockInsightsApi()` and fixes the date with `fixDate()`. Only the job ID (`Math.random`) is masked. The mask
    also covers the "Job:" label, which shares the text node, so both specs assert the label and ID format by text (the standard spec covers dark and mobile).
  - Expected copy per locale is in `insightCopy.ts`. Revenue isn't asserted by text: the same amount shows as USD,
    PLN or EUR without conversion, and it isn't confirmed that this is intended. The screenshots and ARIA baselines
    record the current values.
  - The `insights.aria.yml` files are hand-tightened: `/children: deep-equal`, exact values, and one quoted regex
    for the job ID (`"/Job: [0-9A-F]+/"`; unquoted, the `: ` is invalid YAML). `--update-snapshots=changed` writes
    the random job ID and loose number patterns back, so review and restore these after any refresh.
  - `InsightsPage.waitForReady()` waits for the fonts and lays the two filter selects out again. A select first laid
    out before the web font arrives keeps its text at a different position, even after `document.fonts.ready`
    (1193 raw pixels; delaying the fonts by 300 ms reproduces it). 2 of 10 parallel `desktop-light` runs failed
    without the step, and the first `desktop-dark` baseline had captured that stale state. Other pages with a
    `<select>` can hit the same problem.
  - Known defects with `test.fixme`: the range select and Apply filters do nothing (the category select also has
    only "All categories"), dates and times follow the browser locale instead of the selected language,
    `<html lang>` stays `en`, and pl-PL and de-DE scroll horizontally at 320px.
  - Visible in the baselines: table columns almost touch on `mobile-light`, and several texts have low contrast
    (muted "Generated" and job text, the "Apply filters" label, green revenue in light, faint select borders in
    dark; the dark mode values are estimates).
  - Reported only, no test: the shared header overflows at 768px (no baseline at that width) and the language
    group's accessible name stays "Language" (shared header, outside the `main` ARIA scope).
  - Not covered: loading, empty and API error states, and layouts at 320px and 768px.
- Rendering defaults include locale `en-US`, timezone `UTC`, animations disabled, and caret hidden.

## Playwright MCP

- `@playwright/mcp` is a pinned devDependency, registered at project scope in `.mcp.json` (committed) as server `playwright`.
- It runs through `cmd /c npx` (Windows), with `--browser chromium`. Its output (screenshots, traces) goes to `test-results/mcp/`, which is git-ignored.
- Use it for exploring the app, finding locators and checking UI state interactively. Tests themselves stay in `tests/`.
- If you're not on Windows, change `command`/`args` in `.mcp.json` to `npx @playwright/mcp ...`.

## Code quality: Biome, TypeScript, Husky

- **Biome** (`@biomejs/biome`, exact-pinned) handles linting, formatting and import sorting. Config: `biome.json`.
  - Style: 2-space indent, single quotes, semicolons, trailing commas, line width 120, LF line endings.
  - Also formats JSON and Markdown (incl. this file). Skips `baselines/`, `.claude/settings.local.json`,
    `.claude/skills/**/*.md` (Biome breaks the YAML frontmatter) and everything in `.gitignore`.
- **TypeScript**: `npm run typecheck` (`tsc --noEmit`, strict) over `src/**`, `tests/**` and `playwright.config.ts`.
- **Husky** (exact-pinned) installs git hooks through the `prepare` script, so `npm install` sets them up.
  `.husky/pre-commit` runs:
  1. `biome check --staged`: lint + format + import check on staged files only (it validates, it doesn't fix)
  2. `npm run typecheck`: whole project
  3. `npm run test:tooling`: regression tests for the VRT analysis tooling (`scripts/vrt-analysis.test.mjs`,
     about 2s, fixture-based)
- If the hook fails, run `npm run lint:fix`, re-stage, and commit again. Don't bypass it with `--no-verify`.
- The pre-commit hook doesn't run the Playwright VRT tests, because they need the app's dev server.
- `.gitattributes` forces LF (`eol=lf`) so `core.autocrlf` on Windows doesn't trip the Biome formatter.

## Directory layout

```
src/pages/          # page objects: BasePage + one class per page
src/fixtures/test.ts  # Playwright fixtures that provide the page objects to specs
src/support/environment.mts  # shared test environment: fixed time, project device options, font pinning
src/pages/components/  # shared page parts used by page objects: LiveWidgets, LanguagePicker
src/mocks/          # hardcoded test data: API mock factories (artworkMocks.ts, activityMocks.ts, insightMocks.ts),
                    # API route helpers (mockArtworksApi.ts, mockActivityApi.ts, mockInsightsApi.ts) and expected content (aboutContent.ts, payoutCopy.ts, insightCopy.ts)
tests/              # spec files (*.spec.ts), one per page (e.g. about.spec.ts)
baselines/          # EXPECTED snapshots — COMMITTED to git
  desktop-light/      # one folder per project, then <spec file>/<name>.png
  desktop-dark/
  mobile-light/
test-results/       # ACTUAL/diff snapshots, traces from runs — git-ignored
  desktop-light/      # one output folder per project
  desktop-dark/
  mobile-light/
  results.json        # JSON report for all projects
  mcp/                # Playwright MCP output
playwright-report/  # HTML report — git-ignored
analysis-json/      # timestamped JSON reports organized by analysis skill (git-ignored)
playwright.config.ts
.mcp.json           # project-scoped MCP servers (Playwright MCP)
biome.json          # Biome lint/format config
.husky/pre-commit   # pre-commit validation hook
.gitattributes      # LF line endings
scripts/vrt-results.mjs           # lists failed snapshots (baseline/actual/diff paths) from the last run
scripts/vrt-analysis.test.mjs     # node:test regression tests for vrt-results.mjs + the post-test hook
scripts/vendor-fonts.mjs          # downloads the app's Google Fonts CSS + font files into fixtures/fonts/
scripts/print-project-options.mjs # prints the exact project context options + fonts dir for MCP probes
scripts/responsive-audit.mjs      # measures overflow, overlaps, clipping, touch targets, contrast per viewport (incl. 320px)
fixtures/fonts/                   # vendored web fonts (Inter, JetBrains Mono; SIL OFL), served to every test
fixtures/font-licenses/           # license notices retained when font fixtures are refreshed
.claude/settings.json             # project hooks (VRT post-test hook), committed
.claude/hooks/vrt-post-test.mjs   # after a test run with diffs, tells Claude to offer analysis
.claude/skills/create-vrt-suite/  # orchestrator: composes the skills below into a gated three-language VRT suite
.claude/skills/vrt-analyze/       # VRT analysis procedure + severity/action rubric
.claude/skills/vrt-mask-analysis/ # decides what to mask on a page (MCP + clock/Math.random experiments)
.claude/skills/vrt-baseline-stability/ # judges if a spec's baselines are stable (repeat runs + MCP timing probe)
.claude/skills/responsive-diff-analyzer/ # mobile vs desktop: responsive behaviour or bug, plus WCAG 2.2 checks
.claude/skills/dark-mode-audit/          # vision-based WCAG AA pre-check of dark mode vs light (contrast, icons, links, focus)
.claude/skills/aria-migration-assistant/ # compares before and after accessibility-tree YAML snapshots
.claude/skills/i18n-layout-audit/        # checks text reflow, clipping, and overlap across locale baselines
.claude/skills/i18n-aria-audit/          # compares locale accessibility trees and verifies native action controls
.claude/skills/vrt-mock-factory/         # deterministic TypeScript factory for a view's mocked API data, saved to src/mocks/
                                         # after a determinism review (scripts/determinism-check.mjs in the skill)
.claude/skills/page-object-review/       # SOLID review of a page object and its specs: JSON verdict, review only
.claude/skills/skill-trigger-review/     # reviews a skill's description: misfires on neighbouring tasks, trigger phrases,
                                         # rewritten description; review only
```

## Building a suite (Claude Code)

- `create-vrt-suite` builds or completes the suite for one view: a standard spec (`<view>.spec.ts`, three
  projects) and a locale spec (`<view>.locale.spec.ts`, en-US, pl-PL, de-DE). It composes the other skills in
  gated phases: mocks, masks, language audits, code, page object review, baselines, appearance audits, stability
  and failure detection. `skill-trigger-review` isn't a phase. It's used when a skill description changes.
- Failure detection injects temporary changes in the browser and requires the intended assertion to fail, then
  restores the spec. Those runs use `--update-snapshots=none --reporter=list`.
- The report goes to `analysis-json/create-vrt-suite/`. `dependable` requires every gate to be `pass` or
  `not_applicable`.
- A change to a composed skill's inputs, outputs or limits needs a check of the phase that uses it.

## VRT results analysis (Claude Code)

- Playwright also writes `test-results/results.json` (JSON reporter). It maps every failed snapshot to its
  `-expected` (= baseline), `-actual` and `-diff` images.
- `node scripts/vrt-results.mjs` prints the failures from the last run as JSON (`--summary` for one line each).
  Only unexpected failures are listed (not `test.fail()` or interrupted runs). Each one has a `kind`: `visual`
  (has a diff), `missing-baseline` or `non-visual`. Exit codes: 2 = no results file, 3 = unreadable.
  `VRT_RESULTS_FILE` overrides the file location (used by the tests).
- **Every time Claude runs the tests** and there are visual diffs, the project hook in `.claude/settings.json`
  (PostToolUse + PostToolUseFailure on Bash|PowerShell) makes Claude **ask the user whether to analyse the
  results**.
  - It fires when a shell segment _starts with_ `npx playwright test`, `npm test` or `npm run test[:headed]`.
    It doesn't fire for commands that only mention them (`grep "npm test" …`).
  - It stays silent for: `--help`, `--list`, `--ui`, baseline updates (`-u`, `--update-snapshots[=all|changed]`,
    `test:update`), runs without visual failures (passing, missing baselines, non-visual errors), and results
    more than 2 minutes old (from an earlier run).
  - Background runs: no results exist yet when the hook fires, so it reminds Claude to run
    `node scripts/vrt-results.mjs` when the run finishes, and to ask then.
  - A CLI `--reporter` override replaces the configured reporters, so `results.json` isn't written. The hook
    says so instead of detecting diffs. Run without `--reporter` to get analysis.
  - Tests the user runs outside Claude, or with `!` in the prompt, never trigger it. Ask for analysis or run
    `/vrt-analyze` then.
- If the user says yes, Claude follows the `vrt-analyze` skill: it reads the diff, baseline and actual images
  for every failed snapshot and reports one verdict per snapshot (severity, action, root cause, recommendation), in exactly this format (keyed by
  `<project> › <spec> › <snapshot>`), followed by the visual evidence behind it:

  ```json
  {
    "desktop-light › about.spec.ts › about.png": {
      "severity": "critical | major | minor | noise",
      "action": "block | review | accept",
      "root_cause": "underlying cause + evidence (confirmed or inferred)",
      "recommendation": "concrete next step: what to fix or accept, and where"
    }
  }
  ```

- Analysis never updates baselines. That only happens when the user asks.

## Snapshots: baselines vs. execution output

| Kind                                    | Location                           | In git?              |
| --------------------------------------- | ---------------------------------- | -------------------- |
| Baselines (expected)                    | `baselines/<project>/<spec file>/` | **Yes, commit them** |
| Execution output (actual, diff, traces) | `test-results/<project>/`          | **No**, ignored      |

- Controlled by `snapshotPathTemplate` (global) and `outputDir` (per project, with options from `src/support/environment.mts`) in
  `playwright.config.ts`.
- Generate missing baselines for the projects that run the spec with `npx playwright test <spec> --update-snapshots=missing`.
  Review each project image. Locale-specific `.png` and `.aria.yml` baselines are stored together under their locale project.
- Refresh screenshots with `npm run test:update`. Tag accessibility snapshot tests with `@aria` so this command excludes them.
  Refresh ARIA snapshots deliberately with `npx playwright test --grep @aria --update-snapshots=changed`.
  Review the image or YAML diff before committing.
- Never commit anything from `test-results/` or `playwright-report/`.
- Baselines depend on the OS/font rendering. Generate them on the same platform the suite runs on (currently Windows/local).

## npm scripts

| Script                 | What it does                                              |
| ---------------------- | --------------------------------------------------------- |
| `npm test`             | Run all tests                                             |
| `npm run test:headed`  | Run with a visible browser                                |
| `npm run test:ui`      | Playwright UI mode                                        |
| `npm run test:update`  | Regenerate screenshot baselines                           |
| `npm run report`       | Open the last HTML report                                 |
| `npm run typecheck`    | `tsc --noEmit`                                            |
| `npm run lint`         | `biome check .` (lint + format + imports)                 |
| `npm run lint:fix`     | `biome check --write .` (apply safe fixes)                |
| `npm run format`       | `biome format --write .`                                  |
| `npm run test:tooling` | VRT tooling regression tests (`node --test`)              |
| `npm run validate`     | `lint` + `typecheck` + `test:tooling` (same as the hook)  |
| `npm run fonts:vendor` | Re-download the vendored web fonts into `fixtures/fonts/` |

## Test conventions

- Assert with `await expect(page|locator).toHaveScreenshot('<explicit-name>.png')`. Always give the snapshot an explicit, kebab-case name.
- Wait for a stable state before taking a screenshot (e.g. `networkidle`, specific element visible). No arbitrary `waitForTimeout`.
- Mask or hide dynamic content (dates, random data, avatars) with the `mask` option instead of loosening thresholds.
- Default tolerance: **zero** (`maxDiffPixels: 0`, `threshold: 0`, global). Any changed pixel fails. Loosen it per assertion only when the user agrees, and record why in the commit body.
  - Only exception: `gallery-artworks.png` uses `threshold: 0.03` (`maxDiffPixels` stays 0; all three
    projects). The footer logo (893×201 PNG shown at 106.6×24) has two renderings under parallel load on
    `desktop-light`: 315 px over a zero threshold, at most 9/255 per channel, identical in both failed runs. A probe
    with 6 parallel browsers hit it in 3 of 240 and 3 of 480 screenshots. Waiting for `img.decode()` didn't help
    (4 of 480). The cause, likely Chromium's image downscaling, isn't confirmed. 0.025 still left 1 px.
  - What it hides: faint colour changes on this screenshot, such as a page background going from `#f9fafb` to
    `#f3f4f6` (checked). A changed price digit, a changed title letter and hidden footer text still fail
    (checked). Other pages' screenshots stay at zero.
- Because tolerance is zero, `npm run test:update` rewrites every screenshot baseline that differs at all. Review the diff before committing.
- Time and timers: pages with clock- or timer-driven content call `await xPage.freezeClock()` **before**
  `goto()`. It runs `page.clock.install({ time })` + `page.clock.pauseAt(time)` with `BasePage.FIXED_TIME`.
  Pausing also stops timer-driven `Math.random` tickers and carousels. On `/live` and `/`, a re-rolled
  visitor number (proportional digits) resizes its pill and shifts the neighbouring countdown, which a mask
  can't hide. Masks stay on as a second line of defence.
  - Exception: `/about` uses `fixDate()` (`page.clock.setFixedTime`), not `freezeClock()`. Its stats count
    up through JS timers, and a paused clock would leave them at 0. `fixDate()` pins `Date` while timers keep
    running, and `AboutPage.waitForReady()` waits for the final values.
  - Every full-page snapshot needs `fixDate()` or `freezeClock()`, even without visible time content: the footer
    shows `© <current year>` from the real date, so an unpinned baseline breaks every 1 January.
  - Pausing before `goto()` also stops startup timers and `requestAnimationFrame`. When you add `freezeClock()`
    to a page, check that the frozen baseline looks like the real page (no element stuck mid-fade or missing).
    The home and live baselines were checked.
- Web fonts are vendored: `BasePage.goto()` calls `pinWebFonts()` (`src/support/environment.mts`), which answers
  every `fonts.googleapis.com` and `fonts.gstatic.com` request from `fixtures/fonts/`. Tests never load fonts
  from the network.
  - It fails loudly: if the app requests a different Google Fonts CSS URL than `GOOGLE_FONTS_CSS_URL`, or a font
    file that isn't vendored, `goto()` throws "Web fonts differ from fixtures/fonts/". So a font change in the app
    can't stay hidden behind stale fixtures.
  - `npm run fonts:vendor` downloads into `fixtures/fonts.download/` and replaces `fixtures/fonts/` only when
    every file has arrived. On a network error it exits 1 and leaves the fixtures untouched.
  - If the folder swap fails, the script restores the old `fixtures/fonts/`. A run that finds only
    `fixtures/fonts.previous/` restores it before doing anything else.
  - Why: Google Fonts returns different font files for the same request (by User-Agent, client hints and CDN
    edge). On `mobile-light` it served two different Inter builds about 1 in 8 times, so fresh contexts flipped
    between two glyph renderings (2–121 px diffs on every glyph edge, 14–18 of 60 runs failing). Forwarding the
    requests with a fixed User-Agent was not enough, and it made desktop flaky too. Local font bytes fixed it:
    one rendering state per project across fresh contexts, and 780/780 repeat runs.
  - Glyph-edge diffs (scattered single pixels on text, in red or yellow, with no layout change) point to font
    differences, not content. Check the fonts before masking or loosening anything.
  - If the app changes its fonts: update `GOOGLE_FONTS_CSS_URL`, run `npm run fonts:vendor`, and regenerate the
    baselines on purpose.
- Shared test environment: `src/support/environment.mts` is the single source for `FIXED_TIME`, the project
  device options (`PROJECT_OPTIONS`, `DESKTOP`, `MOBILE`), the locale/timezone defaults and font pinning. It is
  used by `playwright.config.ts`, `BasePage` and the scripts. It is an `.mts` (ES module) so plain Node scripts can
  import it; it must not use `import.meta` (Playwright's config loader compiles it to CommonJS).
  - Probes run in the Playwright MCP sandbox can't import modules: get the exact options with
    `node scripts/print-project-options.mjs` and paste them, never type viewports or user agents by hand.
- Images in a ready-wait: use `BasePage.expectImagesLoaded(locator, count)`. It requires `complete` and
  `naturalWidth > 0`, so a broken (404) image fails instead of ending up in a baseline.
- Masks live in the page object as a `dynamicMasks: Locator[]` getter (only `Math.random` values and catalogue
  data, plus the exception below). Never mask what `freezeClock()` already stabilises (countdowns, "Xd ago", carousels).
  - Exception (agreed with the user): `ActivityPage.dynamicMasks` masks the footer logo. One of 30 parallel
    runs differed by 510 px on `desktop-dark`, with the visible diff on that logo, likely the second rendering
    described for `gallery-artworks.png` (cause not confirmed). The mask keeps zero tolerance everywhere else,
    but a changed or broken footer logo no longer fails `activity.png`.
- Before committing a new or changed baseline, run the `vrt-baseline-stability` skill on its spec. Passing
  repeat runs alone isn't enough.
- **No comments in any file**: code, config, scripts, hooks, `.gitignore`/`.gitattributes`. Use clear names, and
  put the rationale in this file or in commit messages. If a lint rule would need a suppression comment, change the
  code instead.

## Architecture: Page Object pattern

- Page objects live in `src/pages/`, one class per page, file named after the class (`AboutPage.ts` → `AboutPage`).
- Every page extends the abstract `BasePage` (`src/pages/BasePage.ts`):
  - each page declares its route in `readonly path` (relative to `baseURL`, e.g. `'/about'`)
  - `goto()` lives **only** in `BasePage`: it navigates to `this.path`, then calls `waitForReady()`
  - `waitForReady()` waits for `networkidle` by default. Pages override it for page-specific stability waits
    (counters, images, etc.) and call `super.waitForReady()` first.
  - `freezeClock(time = BasePage.FIXED_TIME)` installs and pauses Playwright's clock. Call it before `goto()`.
  - `fixDate(time = BasePage.FIXED_TIME)` only pins `Date` (`setFixedTime`); timers keep running. Call it before `goto()`.
- Locators are getters on the page class. Specs don't build their own page locators. `document` (the `html` element), `main`, `footer` and the level-1 `heading` live in `BasePage`.
- A page part that appears on several pages is a component class in `src/pages/components/`. It receives `page` in
  its constructor and doesn't extend `BasePage`. `LiveWidgets` (countdown, visitor counter) is used inside
  `HomePage` and `LivePage`. `LanguagePicker` is exposed as `PayoutsPage.languagePicker`.
  - `LanguagePicker.select(index)` is positional (English, Polski, Deutsch) because the buttons have no test ids.
    Specs assert the translated heading right after it, so a reordered picker fails clearly. It was checked on
    the desktop layout only. Ask the app team for `language-en`, `language-pl` and `language-de`.
  - `GalleryPage.nextPage` is the last button in the pagination for the same reason. Assert its text with
    `toHaveText`. Ask for `gallery-next`.
- Test data stays out of page objects and specs. API mock factories, API route helpers (call them with `page`
  before `goto()`) and expected content live in `src/mocks/`. A page object that needs data for its ready wait
  takes it as an optional constructor argument with a default (`AboutPage` content, `GalleryPage` expected card
  count).
  - With 0 expected cards, `GalleryPage.waitForReady()` also waits for `emptyMessage`, the only paragraph in
    `main` once the empty view has rendered (a zero card count alone is also true while loading). It has no test
    id; ask for `gallery-empty`. The app shows the same message when `/api/artworks` fails (checked with a 500),
    so this wait can't tell an error from an empty gallery. An empty-state test must mock the response.
- Locator priority (check the live app with Playwright MCP for `data-testid` first):
  1. `getByTestId(...)`, or CSS scoped under a test id (`getByTestId('bid-ticker').locator('p:not(:first-child)')`,
     `board.locator('div:has(> [data-testid="bid-ticker"])')`)
  2. role **without** an accessible name (`getByRole('heading', { level: 1 })`, `getByRole('article')`, `getByRole('form')`)
  3. structural CSS, last resort
  - Don't use name or text locators (`getByRole(..., { name })`, `getByText`) or XPath. Assert text with
    `toHaveText` on a locator instead.
- Known gap: the app (not managed here) has few test ids. Home has `hero-section`, About only `map-placeholder`,
  Live has all widgets. On About, this means two positional or page-wide locators: `AboutPage.stats` is
  `getByRole('region').nth(1)` (breaks if a region is added or reordered above it), and `teamCards` is every
  `article` on the page (breaks if another article appears). The only alternatives are name-based locators,
  which are not allowed. `waitForReady()` checks the heading text so a wrong page fails clearly. Ask the app team
  for test ids on the About sections, stat values and team cards, then switch to them.
- Specs get page objects from Playwright fixtures and **never create them with `new`**. Import `test` and
  `expect` from `src/fixtures/test.ts`. It's the only place that calls `new XPage(page)`.
  - Fixtures are named after the page (`homePage`, `aboutPage`, `livePage`, `studioPage`, `galleryPage`,
    `payoutsPage`, `activityPage`, `insightsPage`). A new page object gets a fixture in the same change.
  - A fixture only builds the page object. Clock setup, mocks, `goto()` and assertions stay in the spec, because
    they differ between tests and their order matters (clock and mocks before `goto()`).
  - A constructor value that tests need to vary is an option fixture: `test.use({ expectedCards: 0 })` changes
    how many cards `galleryPage` waits for.
- Specs call `goto()`, then assert. Snapshot assertions (`toHaveScreenshot`) stay in the spec.

```ts
import { expect, test } from '../src/fixtures/test';

test('about page matches baseline', async ({ page, aboutPage }) => {
  await aboutPage.fixDate();
  await aboutPage.goto();
  await expect(page).toHaveScreenshot('about.png', { fullPage: true });
});
```

## Git

- Feature branches: `feature/<name>`. Don't commit directly to `main`.

### Commit messages: Conventional Commits

Format: `<type>(<optional scope>): <description>`, see https://www.conventionalcommits.org/

```
<type>(<scope>): <short summary>

<optional body: what and why, not how>

<optional footer(s): BREAKING CHANGE: ..., Refs: #123>
```

**Types**

| Type       | Use for                                                    |
| ---------- | ---------------------------------------------------------- |
| `feat`     | New test coverage, new page object/fixture, new capability |
| `fix`      | Fixing a broken or flaky test, wrong locator, bad config   |
| `test`     | Adding or adjusting test cases without new infrastructure  |
| `baseline` | Adding or updating baseline snapshots only (`baselines/`)  |
| `refactor` | Code restructuring with no behavior change                 |
| `chore`    | Dependencies, tooling, config, MCP, `.gitignore`           |
| `docs`     | `CLAUDE.md`, README, comments                              |
| `ci`       | CI pipeline changes                                        |
| `style`    | Formatting only                                            |
| `perf`     | Faster test runs                                           |
| `revert`   | Reverting a previous commit                                |

**Scopes** (optional, kebab-case): name the area, e.g. `config`, `mcp`, `fixtures`, `pages`, or a page/feature name like `home`, `gallery`.

**Rules**

- Summary: imperative mood ("add", not "added"/"adds"), lowercase, no trailing period, ≤ 72 chars.
- One logical change per commit. Commit baseline updates separately (`baseline:`) from code changes when possible, and say in the body why the visuals changed.
- Breaking changes (e.g. renamed fixtures, changed snapshot paths that invalidate baselines): add `!` after the type/scope and a `BREAKING CHANGE:` footer.
- Body lines wrap at 100 chars.

**Examples**

```
chore: initialize playwright project with vrt config
chore(mcp): add playwright mcp server
feat(fixtures): add home page object fixture
test(home): cover header and hero section snapshots
baseline(home): update hero snapshot after new brand colors
fix(config): disable animations to stop flaky gallery diffs
refactor(pages)!: rename GalleryPage to CollectionPage

BREAKING CHANGE: fixture `galleryPage` renamed to `collectionPage`
```

## Changelog

- 2026-11-29: Initial Playwright setup: config, separate baselines/test-results locations, npm scripts (incl. `report`), smoke VRT test.
- 2026-11-29: Added Playwright MCP (`@playwright/mcp` devDependency + project-scoped `.mcp.json`).
- 2026-11-29: Added Conventional Commits rules for commit messages.
- 2026-11-29: Added Biome (lint/format), Husky pre-commit hook (Biome on staged files + typecheck), `lint`/`lint:fix`/`format`/`validate` scripts, `.gitattributes` (LF).
- 2026-11-29: Snapshot tolerance set to zero (`maxDiffPixels: 0`, `threshold: 0`), replacing `maxDiffPixelRatio: 0.01`.
- 2026-11-29: Introduced Page Object pattern (`src/pages/`, `BasePage` with `path` + `goto()`, `HomePage`, `AboutPage`). Renamed `smoke.spec.ts` → `home.spec.ts` (baseline moved to `baselines/home.spec.ts/`).
- 2026-11-29: VRT results analysis: JSON reporter (`test-results/results.json`), `scripts/vrt-results.mjs`, project hook that offers analysis after test runs with diffs, `vrt-analyze` skill (severity/action verdicts).
- 2026-11-29: `vrt-analyze` verdicts now also include `root_cause` and `recommendation`.
- 2026-11-29: Code-review fixes for VRT tooling: hook matches only real test runs, ignores stale results, handles background runs and `--reporter`; `vrt-results.mjs` adds `kind` (`missing-baseline`), per-snapshot pixel counts, exit code 3; `test:tooling` regression tests (also in pre-commit).
- 2026-11-29: Added `vrt-mask-analysis` skill: must/should/nice-to-mask JSON for a page, proven via Playwright MCP experiments (frozen clock, stubbed `Math.random`).
- 2026-11-29: Both analysis skills save their JSON to `analysis-json/<skill>/` (git-ignored).
- 2026-11-29: Live page VRT tests (`LivePage`, `live.spec.ts`: full page, stat cards, drop banner). Masks from `vrt-mask-analysis`; clock installed + paused before `goto` (frozen timers stop random tickers from shifting the banner layout).
- 2026-11-29: Removed all comments from code/config files (rationale moved here). Locators moved to `data-testid` (or test-id-scoped CSS) and nameless roles. No more names, `getByText` or XPath.
- 2026-11-29: Added `vrt-baseline-stability` skill: `{ stable, flaky_elements, recommendation }` from 10× serial + 10× parallel runs and an MCP timing probe; saved to `analysis-json/vrt-baseline-stability/`.
- 2026-11-29: Stabilised the home snapshot per `vrt-baseline-stability`: `BasePage.freezeClock()` (install + pauseAt, shared `FIXED_TIME`), `HomePage.dynamicMasks` (visitor number), home baseline regenerated (countdown 30d 00:00:00, date on the fixed clock). Live spec uses `freezeClock()` too.
- 2026-11-29: Code-review fixes: About heading text check, read-only `STAT_VALUES`, home testimonial scoped to `testimonial-timestamp`, analysis file names keep milliseconds. Documented the About clock exception, the frozen-baseline check and the About locator gap.
- 2026-11-29: About baseline pinned to a fixed date via new `BasePage.fixDate()`: the footer year came from the real date and would have broken the baseline on 2027-01-01 (found by `vrt-baseline-stability`).
- 2026-11-29: Studio page VRT tests (`StudioPage`, `studio.spec.ts`: full page, KPI cards, payout + clock panels). `freezeClock()` freezes payout countdown, "updated Xs ago" and studio clock (unmasked). Masks from `vrt-mask-analysis`: session, revenue, viewers, conversion and the live sales feed are random from the first render (pausing timers does not help), top sale is catalogue data. Judged stable by `vrt-baseline-stability` (60/60 runs + timing probe). `/studio` has no link in the UI, so tests navigate directly.
- 2026-11-29: Three projects `desktop-light`, `desktop-dark`, `mobile-light` (Pixel 7) replace `chromium`. Baselines moved to `baselines/<project>/<spec>/<name>.png` (desktop-light = old chromium, byte-identical, except `home.png`, which was regenerated when the featured prices got masked, see the next entry); dark and mobile baselines added. Run output per project in `test-results/<project>/`. Analysis tooling and skills include the project (`<project> › <spec> › <snapshot>`).
- 2026-11-29: More home VRT tests (hero, featured artworks, testimonials, header, footer) in all three projects; featured artwork prices masked (should_mask from `vrt-mask-analysis`). Web fonts vendored into `fixtures/fonts/` and served by `BasePage.pinWebFonts()`: Google Fonts returned varying font files and made mobile (and later desktop) snapshots flaky. Suite now 780/780 over 10x serial + 10x parallel.
- 2026-11-29: Added `responsive-diff-analyzer` skill + `scripts/responsive-audit.mjs`: compares mobile-light with desktop snapshots, classifies each difference as responsive or bug, and checks WCAG 2.2 (reflow at 320px, contrast, target size, alt). Output `{ responsive_correct, issues }`.
- 2026-11-29: Added `dark-mode-audit` skill: vision-estimated WCAG AA pre-check of desktop-dark vs desktop-light (text contrast, icon/logo visibility, link distinguishability, focus rings captured via MCP). Output `{ wcag_aa_pass, violations }`, explicitly not proof of compliance.
- 2026-11-29: `vrt-mask-analysis` gained a mandatory visual mask check (step 5b): masked full-page screenshots in all three projects, reviewed by eye before the JSON is written.
- 2026-11-29: Code-review fixes: shared `src/support/environment.mts` (config, BasePage and scripts no longer duplicate device options or font routing); font pinning fails loudly on an unexpected CSS URL or missing font file; `fonts:vendor` stages downloads and keeps fixtures on failure; image ready-waits require `naturalWidth > 0`; skill probes pin fonts and use printed project options (Pixel 7 is 412×839, not 915); audit script handles nested routes and spec paths.
- 2026-11-29: Added `aria-migration-assistant` to compare before and after accessibility trees and report semantic changes, screen-reader impact, and a migration verdict. Reports are saved to `analysis-json/aria-migration-assistant/`.
- 2026-11-29: Added English, Polish, and German desktop-light projects for `/payouts`, with a separate screenshot and accessibility baseline per locale. The Payouts screenshot captures the live date and reference while the page is under review.
- 2026-11-29: Added `i18n-layout-audit` to review localized text layout with Playwright MCP and explain which issues a pixel diff would catch.
- 2026-11-29: Added `i18n-aria-audit` to compare accessibility structure between locales and verify native control fixes with exact YAML and keyboard evidence.
- 2026-11-29: Marked known Payouts bugs with individual `test.fixme` cases, added a native button and Tab contract for Export, and excluded `@aria` tests from screenshot updates.
- 2026-11-30: Closed Payouts coverage gaps from code review: screenshot test re-enabled (`fixDate()` + reference mask), balance and recipient values added to the ARIA baselines, active Export presence check, and a per-locale pending status assertion by test id instead of an English text absence check.
- 2026-11-30: `responsive-audit.mjs` maps `.locale`/`.visual` spec names to their page route and fails on an error response or a page without `<main>` (unknown routes return HTTP 200). `vendor-fonts.mjs` restores the old fonts when the folder swap fails.
- 2026-11-30: Added `vrt-mock-factory` skill: analyses a view (network calls, response shape, rendering) and returns one TypeScript block (interface + `slice(count)` factory, every value hardcoded) plus a one-line `toEqual` determinism check. It stops for views without API calls.
- 2026-11-30: Added `src/mocks/artworkMocks.ts` (`createArtworkMocks(count?)`, 12 hardcoded artworks for `/api/artworks`), generated with `vrt-mock-factory`.
- 2026-11-30: `vrt-mock-factory` now always saves the checked factory to `src/mocks/<item>Mocks.ts` and updates this file. It asks before overwriting a factory that something imports.
- 2026-11-30: `vrt-mock-factory` gained a mandatory determinism review before saving (read-through, search, and `scripts/determinism-check.mjs`: blocked randomness/clock/locale/network calls and machine-setting reads, byte-identical output across two processes with different time zones, no shared state). It saves a `{ deterministic, violations, unit_test }` report to `analysis-json/vrt-mock-factory/` and saves the factory only when the report passes.
- 2026-11-30: Gallery screenshot test in `gallery.visual.spec.ts` (`gallery-artworks.png`, all three projects): `/api/artworks` mocked with `createArtworkMocks()` through `GalleryPage.mockArtworks()`, date fixed with `fixDate()`, no masks. `GalleryPage.waitForReady()` now waits for the six card images, also for the ARIA test, which still uses the real API.
- 2026-11-30: Added `page-object-review` skill: reviews one page object with its specs for SRP/OCP/DIP violations (page objects provided by `test.extend`, locator and action usage, leaked assertions, duplication, brittle selectors checked on the live DOM, test data outside factories). Approves only with no violations; reports go to `analysis-json/page-object-review/`.
- 2026-11-30: Fixed all `page-object-review` findings: `main` moved to `BasePage`, shared `LiveWidgets` and `LanguagePicker` components, unused locators removed, API mocking and expected content moved to `src/mocks/`, configurable `GalleryPage` card count, and no more name or text locators in page objects.
- 2026-11-30: Moved the level-1 `heading` getter from three page objects into `BasePage` (second `page-object-review` pass).
- 2026-11-30: Page objects now come from Playwright fixtures (`src/fixtures/test.ts`, with an `expectedCards` option); specs no longer call `new`. `page-object-review` treats `new XPage(page)` outside the fixtures file as a DIP violation.
- 2026-11-30: With 0 expected cards, `GalleryPage` now waits for the empty-gallery message, so a loading view no longer counts as ready.
- 2026-11-30: `gallery-artworks.png` allows `threshold: 0.03` (agreed with the user) for a rare second rendering of the footer logo.
- 2026-11-30: Added `skill-trigger-review` skill: checks whether a skill's description can fire on masking, thresholds, Page Objects or other neighbouring work, and returns `{ specific_enough, would_misfire_on, trigger_phrases, improved_description }`. A skill's own job doesn't count as a misfire. Reports are saved to `analysis-json/skill-trigger-review/`.
- 2026-11-30: Narrowed the `vrt-mock-factory` description after `skill-trigger-review`: it now excludes masking and other flakiness fixes, thresholds, Page Objects and Playwright fixtures, wiring mocks into specs, and mocking API error responses.
- 2026-11-30: Ran `skill-trigger-review` on all skills and applied the new descriptions: each one now lists its trigger phrases and ends with a `NOT for` clause. `vrt-analyze`, `vrt-baseline-stability` and `vrt-mask-analysis` had failed the specificity check.
- 2026-11-30: Activity page screenshot test (`ActivityPage`, `activity.spec.ts`: `activity.png`, all three projects). `/api/activity` returns random entries dated from the real clock, so it is mocked with `createActivityMocks()` (`src/mocks/activityMocks.ts`, 6 hardcoded events, generated with `vrt-mock-factory`) through `mockActivityApi()`; date fixed with `fixDate()`, only the footer logo masked, zero tolerance.
- 2026-11-30: Added `create-vrt-suite` skill: orchestrates the VRT skills into a gated suite for one view in en-US, pl-PL and de-DE, adds a failure-detection gate (injected changes must fail the tests), and reports `dependable` or `not_dependable` to `analysis-json/create-vrt-suite/`.
- 2026-11-30: Added `createInsightMocks` (`src/mocks/insightMocks.ts`, 6 hardcoded artworks for `/api/insights`, generated with `vrt-mock-factory`) and `mockInsightsApi()`.
- 2026-11-30: Added the Insights suite with `create-vrt-suite`: `InsightsPage`, `insights.spec.ts`, `insights.locale.spec.ts`, `insightCopy.ts`, 9 baselines and a select relayout in the ready wait. The `document` locator moved from `PayoutsPage` to `BasePage`.
