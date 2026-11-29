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
- Browser: Chromium only (single project `chromium`), 1280×720, `deviceScaleFactor: 1`
- Deterministic rendering: locale `en-US`, timezone `UTC`, light color scheme, animations disabled, caret hidden

## Playwright MCP

- `@playwright/mcp` is a pinned devDependency, registered at project scope in `.mcp.json` (committed) as server `playwright`.
- It runs through `cmd /c npx` (Windows), with `--browser chromium`. Its output (screenshots, traces) goes to `test-results/mcp/`, which is git-ignored.
- Use it for exploring the app, finding locators and checking UI state interactively. Tests themselves stay in `tests/`.
- If you're not on Windows, change `command`/`args` in `.mcp.json` to `npx @playwright/mcp ...`.

## Directory layout

```
tests/              # spec files (*.spec.ts)
baselines/          # EXPECTED snapshots — COMMITTED to git
test-results/       # ACTUAL/diff snapshots, traces from runs — git-ignored
playwright-report/  # HTML report — git-ignored
playwright.config.ts
.mcp.json           # project-scoped MCP servers (Playwright MCP)
```

## Snapshots: baselines vs. execution output

| Kind | Location | In git? |
|---|---|---|
| Baselines (expected) | `baselines/<spec file>/<name>-<project>.png` | **Yes, commit them** |
| Execution output (actual, diff, traces) | `test-results/` | **No**, ignored |

- Controlled by `snapshotPathTemplate` and `outputDir` in `playwright.config.ts`.
- Create or update baselines only on purpose: `npm run test:update`. Review the image diff before committing.
- Never commit anything from `test-results/` or `playwright-report/`.
- Baselines depend on the OS/font rendering. Generate them on the same platform the suite runs on (currently Windows/local).

## npm scripts

| Script | What it does |
|---|---|
| `npm test` | Run all tests |
| `npm run test:headed` | Run with a visible browser |
| `npm run test:ui` | Playwright UI mode |
| `npm run test:update` | Regenerate baselines (`--update-snapshots`) |
| `npm run report` | Open the last HTML report |
| `npm run typecheck` | `tsc --noEmit` |

## Test conventions

- Assert with `await expect(page|locator).toHaveScreenshot('<explicit-name>.png')`. Always give the snapshot an explicit, kebab-case name.
- Wait for a stable state before taking a screenshot (e.g. `networkidle`, specific element visible). No arbitrary `waitForTimeout`.
- Mask or hide dynamic content (dates, random data, avatars) with the `mask` option instead of loosening thresholds.
- Default tolerance: `maxDiffPixelRatio: 0.01` (global). Change it per assertion only with a comment saying why.

## Architecture: Page Object + fixtures

- Planned: Page Object pattern exposed via custom Playwright fixtures.
- **Details TBD. The user will advise on structure and naming.** Don't introduce page objects or fixtures until they do.
- `tests/smoke.spec.ts` is a temporary smoke test, to be refactored once the pattern is agreed.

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

| Type | Use for |
|---|---|
| `feat` | New test coverage, new page object/fixture, new capability |
| `fix` | Fixing a broken or flaky test, wrong locator, bad config |
| `test` | Adding or adjusting test cases without new infrastructure |
| `baseline` | Adding or updating baseline snapshots only (`baselines/`) |
| `refactor` | Code restructuring with no behavior change |
| `chore` | Dependencies, tooling, config, MCP, `.gitignore` |
| `docs` | `CLAUDE.md`, README, comments |
| `ci` | CI pipeline changes |
| `style` | Formatting only |
| `perf` | Faster test runs |
| `revert` | Reverting a previous commit |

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
