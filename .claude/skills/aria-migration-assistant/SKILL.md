---
name: aria-migration-assistant
description: Compare before and after accessibility-tree YAML snapshots of the same view and return a JSON migration verdict covering changed roles, accessible names, hierarchy, states and their screen-reader impact. Use for "ARIA migration verdict", "before and after ARIA snapshots", "accessibility tree diff" or "review a semantic migration". NOT for performing native element migrations, updating ARIA baselines, comparing ARIA snapshots across locales, masking, thresholds or Page Objects.
---

# ARIA migration assistant

Read the two YAML snapshots in the supplied before → after order. Compare roles, accessible names, hierarchy, and meaningful states such as `expanded`, `checked`, and `disabled`. A semantic change can leave every pixel identical.

## Compare the trees

- Check that both snapshots cover the same view, viewport, interaction state, and scope where that information is available. If the inputs are missing, unreadable, or cover different states, use `investigate` and report only changes supported by comparable evidence.
- Match nodes by purpose using their names, ancestors, and nearby stable nodes. A `generic` node that becomes a `button` for the same action is one role change. A node moved under a different landmark is a structure change.
- Report a meaningful change once. Use `role_changed` for a different role, `label_changed` for a changed, missing, or newly exposed accessible name, `structure_changed` for changes in nesting, meaningful order, heading levels, or exposed states, and `item_added` or `item_removed` for unmatched semantic nodes. Ignore reference IDs, formatting, and volatile data that leaves the semantics intact. Treat omission from a partial or pruned snapshot as insufficient evidence of removal from the live tree.
- Name the affected element and explain what someone using a screen reader can now find, navigate to, distinguish, or hear. Describe the exposed role, name, or state without promising exact announcement wording.

## Judge the migration

- List improvements supported by the trees or supplied markup. If the migration to a native `<button>` is confirmed, call out built-in Enter and Space activation, default keyboard focus for enabled buttons, and button role and name exposure. Credit focus movement or restoration only where the specific native control or verified interaction provides it. A `button` role in YAML alone leaves keyboard handling, focus behavior, and native markup unverified.
- Set `needs_screenshot` to `true` when supplied evidence indicates an appearance change. Default to `false` for semantic changes. The accessibility tree alone provides no visual evidence, and a pixel comparison cannot verify a semantic change.
- Use `approve` when the comparison supports the migration and shows no accessibility regression. Use `investigate` for incomplete evidence, an unexplained semantic change, or behavior that needs keyboard or focus verification before deciding. Use `reject` for a confirmed regression, such as an operable control losing its role or accessible name, or essential content disappearing from a comparable tree.

## Output

Return exactly one valid JSON object as raw JSON, with no Markdown wrapper or extra text. Use one literal value for each enum and empty arrays when there are no supported entries.

```json
{
  "changes": [
    {
      "type": "role_changed | label_changed | structure_changed | item_added | item_removed",
      "description": "<what changed>",
      "impact_on_screen_reader": "<impact on the screen reader>"
    }
  ],
  "a11y_improvements": ["<supported improvement>"],
  "needs_screenshot": false,
  "verdict": "approve | investigate | reject"
}
```

## Save the JSON

Save the same JSON object to `analysis-json/aria-migration-assistant/<view>-<timestamp>.json` before returning it. Create the directory if needed.

- `<view>` is the filename-safe view name, such as `gallery` for `/gallery`. Use `comparison` when the view is unknown.
- `<timestamp>` is the current UTC time with milliseconds and filename-safe separators. Generate it with `new Date().toISOString().replace(/[:.]/g, '-')`.

Read the saved file back and verify that it parses as JSON. Keep the report in the git-ignored `analysis-json/` directory. The reply contains only the JSON object.
