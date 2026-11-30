---
name: i18n-aria-audit
description: Compare a view's accessibility-tree structure across two locales, identify action controls exposed as text, and verify native HTML fixes with Playwright MCP without changing the app. Use for "i18n ARIA audit", "compare ARIA snapshots across locales", "locale accessibility tree comparison" or "localized action exposed as text". NOT for before and after migration verdicts for one view, writing ARIA snapshot tests or updating ARIA baselines, masking, thresholds or Page Objects.
---

# i18n ARIA audit

Use the two supplied snapshots or capture the requested locales through Playwright MCP. Use the same route, viewport, interaction state, landmark or control group, and serializer for both. Set the browser locale and select the corresponding in-app language when a picker exists. Confirm the selection using a translated heading or control. Use complete snapshots for node counts and structural parity. If the available fixtures are pruned, report parity only within the captured scope.

## Compare the structure

- Normalize translated accessible names and text values, keeping the role or `text` node, sibling order, depth, and parent-child relationships. Keep node types distinct even when their labels are similar. Leave MCP reference IDs, cursor annotations, and metadata such as `/url` out of the node count.
- Compare ordered role trees and count the nodes in each, including the scoped root if shown. Report each role, nesting, order, addition, or removal difference with the exact YAML lines from both languages. Flag differences in semantic properties such as heading level or expanded state separately when observed.
- Include an explicit structural verdict. A matching tree can reproduce the same accessibility defect in both languages.

## Inspect the actions

- Quote the exact snapshot lines for each requested action. A button-looking action exposed as `- text: …` or a `generic` node lacks an interactive role. Inspect the underlying element and test keyboard focus with Tab when a live page is available. Nearby DOM text may still be read in browse mode, while a missing role makes the action unavailable through button or link navigation.
- Explain the keyboard and screen-reader impact of each mismatch. Separate evidence from the tree, such as a missing role, from behavior verified in the browser, such as Tab skipping the control. A `button` role alone is insufficient evidence of native keyboard handling.
- Show a native HTML replacement and preserve the localized text, styles, identifiers, and action handler. Use `<button type="button">` for an in-page action and `<a href="…">` for navigation or a direct downloadable URL. Use `<button type="submit">` when submitting a form is the intended action.
- When a live page is available, verify the proposal in a disposable browser context. Capture an updated `ariaSnapshot()` of the same group, check Tab reachability, and safely exercise Enter and Space for a button with a temporary handler when the real action has side effects. An isolated prototype leaves the checked-in app and baselines untouched. Label any unverified YAML as expected output.

## Report

Return the languages, scope, node counts, and structural differences first. Then give the exact observed YAML lines, the impact for each offending control, the replacement markup, and the corrected YAML for both locales.

End with a short pixel-diff verdict. Call out which changes are invisible to a screenshot when styling stays the same, including role, accessible name, tab order, and keyboard activation. If you compare before and after images, use the same viewport and interaction state and say whether the pixel comparison matched.
