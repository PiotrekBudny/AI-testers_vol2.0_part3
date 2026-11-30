---
name: i18n-layout-audit
description: Audit a localized view in Playwright MCP for text clipping, ellipses, overflow and overlap, compare locale baselines, name likely Tailwind causes and report which defects a pixel diff would catch. Use for "i18n layout audit", "translated text is clipped", "layout review after translation" or "check a new language layout". NOT for VRT baseline stability checks, responsive checks unrelated to translation, fixing layout CSS or writing translations, masking, thresholds or Page Objects.
---

# i18n layout audit

Review one route using the requested languages and widths. If the request leaves those open, use the route's locale projects, their baseline widths, and the relevant responsive widths. In this repo, `node scripts/print-project-options.mjs` prints the project settings. Include the mobile profile and 320px when checking narrow reflow. When navigation changes at a breakpoint, sample the first width using the expanded navigation as well.

## Load each locale

- Open the saved screenshot baselines for the view when available. Record the language, viewport, and rendering state each covers.
- Navigate to the view in Playwright MCP and take an accessibility snapshot. Use the snapshot's roles and accessible names to select the in-app language when a picker exists. Match the browser locale too so date and number formatting follows the intended language. Confirm the language via a translated heading or control. Browser locale alone can leave some formatters on a fallback.
- Use the baseline's viewport, theme, font fixtures, and page state when recreating it. Wait for `document.fonts.ready` and the translated content before measuring. Inspect the rendered route, including shared header and footer text. Keep audit captures in `test-results/mcp/` if saving evidence.
- Leave the app, tests, and saved baselines untouched during the audit.

## Measure and classify

- Find text clipped by its own box or by an ancestor. Compare `scrollWidth` with `clientWidth` for `overflow-hidden`, `truncate`, and nowrap candidates. Check text ranges against the nearest containing box and viewport edges. Compare the document scroll width with the layout viewport and locate the text or control causing any horizontal spill.
- Check neighbouring text for overlap using line or text-range rectangles. Confirm each candidate in a screenshot at the same width. A range can include glyphs suppressed by an ellipsis, and inline fragments can share rectangles without visible overlap. A CSS class alone is also insufficient evidence that clipping occurs.
- Use `bug` when an action, label, or value becomes unreadable or extends outside its container. Treat a partial account number or action label as a bug even if the full string appears in the DOM or accessibility tree.
- Use `intended` for readable wrapping, stacking, or reflow. Use `i18n-expected` for valid locale-specific currency, number, or date formats. Check locale expectations against the actual values and copy, since fallback English or fallback currency can look plausible in a screenshot.
- For each bug, give the likely Tailwind cause and a concrete fix. Check the element and its parent in source or computed styles when available. Consider fixed width, `truncate`, `whitespace-nowrap` with clipping, a missing `min-w-0` on a flex child, a flex row that needs to wrap, and compounds that need `break-words`.

## Report

Return a Markdown table with these columns, followed by a short verdict paragraph:

| element | language | observation | classification | tailwind cause | fix |
|---|---|---|---|---|---|

Include the tested widths and the visible effect in each relevant observation. Group identical findings only when all affected languages and widths remain clear. Mention languages with no observed layout issues in the checked scope.

In the verdict, identify which changes a pixel diff would flag against the same locale and viewport, which defects are already visible in the saved baseline, and which widths lack baseline coverage. A pixel comparison can only detect a change from the saved image. Use semantic or content checks for defects such as missing roles, the wrong document language, or untranslated strings already present in a baseline.
