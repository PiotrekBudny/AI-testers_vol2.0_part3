---
name: page-object-review
description: Review a Playwright page object, and the specs that use it, for SOLID violations (SRP, OCP, DIP). Checks locators and actions and how they are used, that specs get page objects from test.extend fixtures instead of creating them with new, assertions leaked into page objects, duplicated locators, brittle or raw CSS selectors, and test data that belongs in a factory. Returns a JSON verdict that is approve only when there are no violations. Use whenever someone asks to review, audit or check a page object, page class, locators, page actions, POM design, SOLID or fixtures, including "is this page object any good" and reviews of a newly added or changed page object, even if they don't mention SOLID. Review only, it doesn't change code.
---

# Page object review

Question to answer: **can this page object and its specs change for one reason at a time, without brittle or
repeated code?**

Input: a page (`gallery`, `GalleryPage`, `src/pages/GalleryPage.ts`, `/gallery`). The user names the page. If
they don't and the conversation doesn't make it obvious, ask which one. "All pages" gives one report covering
all of them, with the file named in every `issue`.

## 1. Read the standards and the code

Read `CLAUDE.md` first. Its page object, locator and fixture rules are the project's standard, and they change.
A review that recommends something the project forbids is wrong.

Then read everything that takes part in the page, not only the class:

- the page object and its base class
- every spec that imports it (search `tests/`), including how each uses every locator and action
- the fixtures file, and anywhere else `test.extend` appears
- data it uses: factories in `src/mocks/`, constants, inline objects in specs and page objects
- the other page objects, to find duplication across classes

## 2. Check

Search to find candidates, then read the code to judge them. A search hit alone isn't a violation, and a clean
search doesn't prove there is none.

### Initialization: Playwright fixtures, not `new`

Specs receive page objects from Playwright fixtures (`test.extend`). A spec that builds its own page object is
tied to its constructor, so every constructor change edits every spec.

Find every place a page object (a class extending the base page) is created, then judge:

- Violations (DIP): `new XPage(...)` in a spec, hook or helper, even once; a spec that imports `test` from
  `@playwright/test` while using a page object, or imports the page class to create it; a page object that creates
  its own collaborators (browser, context, page, another page object) instead of receiving them; a hardcoded host
  or environment lookup inside a page object. The `fix` names the fixtures file and the fixture.
- The one allowed place for `new XPage(...)` is inside a fixture, in the shared fixtures file named in
  `CLAUDE.md`. Fixtures defined separately inside specs, or the same fixture defined twice, are a violation (SRP).
- A constructor value that tests need to vary is an option fixture (`{ option: true }`, set with `test.use`), so
  no spec has to fall back to `new`. A missing one is a violation only when a spec needs the other value.
- A fixture only builds and hands over the page object. Clock setup, mocks, `goto` or assertions hidden in a
  fixture are a violation (SRP): they differ between tests, and their order has to be visible in the spec.
- Violations (SRP): the same setup (clock, mocks, `goto`) copied between tests in one spec where a `beforeEach`
  would hold it. Setup that really differs between tests isn't a copy.
- A page object composing a component class that doesn't extend the base page isn't creating a page object.
  Specs reach the component through the page object and don't build it themselves.

If `CLAUDE.md` still tells specs to create page objects with `new`, report that conflict to the user.

### Locators and actions

List each locator and action, then search for its callers.

- Unused locators or actions are dead code (SRP).
- Specs that build their own page locators, or reach through `page` for something the page object owns.
- Actions should express one thing a user or test does. Flag an action that also verifies a result, picks its
  own test data, or does an unrelated second job.
- A class that mixes unrelated jobs, such as page interaction and network mocking (SRP).
- Values fixed inside the class that stop a legitimate new use without editing it (OCP): a readiness wait that
  only works for a full page of results would block an empty-state test.
- Base classes that must be edited, or subclasses that must disable base behaviour, to add a page (OCP).

### Assertions

Web-first waits in `waitForReady()` and its helpers are allowed when they only establish that the page is stable
enough to use: visible, expected count, images loaded, a value that has stopped changing, or a check that the
right page opened.

An assertion has **leaked** when the page object verifies what a test is about: any `toHaveScreenshot`,
`toMatchAriaSnapshot` or other business outcome, `expect` inside an action or getter, a public `verify*` or
`expect*` method for specs, or a readiness wait pinned to content that only some tests want. Leaks are SRP
violations. Judge by what the line does, not by the presence of `expect`.

### Duplication

`duplicated_locators` is `true` when the same element is defined in more than one place: two getters in one
class, the same getter in several page objects (it belongs in the base class or a shared component object), or a
spec repeating a page object's locator. Different spellings that resolve to the same element count too. Report
duplicated actions, waits and setup as violations as well, though they don't set this flag.

### Selectors

Judge against the locator priority in `CLAUDE.md`. A selector is brittle when a harmless UI change can break it
or silently retarget it: styling classes, position (`nth`, `first`, `last`, `nth-of-type`, `:first-child`),
deep DOM chains, XPath, or visible and accessible text where the project bans it.

Before judging, **look at the live DOM** with Playwright MCP to see which test ids really exist, and propose only
a replacement you saw match exactly the intended element. The point is "no brittle selectors if possible":

- A better selector exists: violation (OCP), with that selector as the `fix`.
- No better selector exists without changing the app: not a violation. List it on the `Accepted:` line of the
  output with the test id to request from the app team. Don't trade one brittle form for another.
- A selector the project forbids outright is a violation even without a good replacement. The `fix` says what to
  request and what to use meanwhile.
- The app can't be reached: judge from the code, and say on the `Reviewed:` line that the DOM wasn't checked.

`raw_css_selectors` is `true` when at least one **violation** is about a CSS or XPath string: unscoped, or
dependent on position or styling. A simple selector scoped under a test id, such as
`getByTestId('artwork-grid').locator('img')`, doesn't set it.

### Data in factories

Test data belongs in a factory (`src/mocks/` for mock API data): mock responses, user input, expected content,
per-locale copy and lists of records, whether it sits in a spec or a page object (SRP). Not test data: the
route `path`, selectors, snapshot names, test titles, bug annotations, and a single literal that only has meaning
in the one assertion using it. A fix names the factory file and function, and keeps values hardcoded.

## 3. Classify

Every finding gets exactly one of the three principles. Use the one that explains what to change:

| Principle | Use for                                                                                              |
| --------- | ---------------------------------------------------------------------------------------------------- |
| `SRP`     | mixed jobs, leaked assertions, inline test data, duplicated locators, actions or setup, dead code    |
| `OCP`     | brittle selectors, fixed values or branches that force editing the class for a new case               |
| `DIP`     | hardcoded or self-created dependencies, the wrong or mixed way of creating page objects               |

An interface-segregation problem goes under `SRP`, and a substitution problem under `OCP`.

- One entry per root cause. If one change fixes several places, list them in one `issue`.
- `issue`: what is wrong and where, as `file:line`, with the consequence in a few words.
- `fix`: a concrete change that follows `CLAUDE.md`: which code moves where, or the replacement selector.
- Report only what you can point to in the code. Style preferences and "could be nicer" aren't violations.
- Judge code you wrote earlier in the conversation the same way as any other.

## 4. Output

```json
{
  "assertions_leaked": false,
  "violations": [
    {
      "principle": "SRP | OCP | DIP",
      "issue": "<what is wrong and where>",
      "fix": "<concrete change>"
    }
  ],
  "duplicated_locators": false,
  "raw_css_selectors": false,
  "verdict": "approve | needs_changes"
}
```

- `verdict` is `approve` **only when `violations` is `[]`**. One violation, however small, means
  `needs_changes`. Don't leave a real finding out to reach `approve`.
- Every `true` flag has at least one matching entry in `violations`, so a report with a `true` flag is never
  `approve`.
- `principle` is one value: `SRP`, `OCP` or `DIP`.
- No other keys.

Return exactly these, in this order:

1. The report in one `json` block.
2. `Reviewed: <files>; initialization: <test.extend in which fixtures file, and any specs still using new>`
3. Only if there are any: `Accepted: <brittle selectors with no better option, and the test id to request>`
4. `Saved: analysis-json/page-object-review/<file>.json`

Write the strings in the language the user is writing in.

## 5. Save the JSON

Save every review without waiting to be asked, whether the verdict is `approve` or `needs_changes`, the same way
as the other analysis skills. Each run writes a new timestamped file, so earlier reports are never overwritten.

Save exactly the JSON from the report to `analysis-json/page-object-review/<page>-<timestamp>.json`:

- `<page>`: kebab-case page name without `Page` (`GalleryPage` → `gallery`), or `all`
- `<timestamp>`: now in UTC, filename-safe with milliseconds (e.g. `2026-11-29T16-05-12-345Z`):
  `node -e "console.log(new Date().toISOString().replace(/[:.]/g,'-'))"`

Check the file parses
(`node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" <file>`).
`analysis-json/` is git-ignored: never commit it.

## Rules

- Review only. Don't edit page objects, specs, factories or baselines unless the user asks for the fixes.
- Close every browser context you open.
