---
name: vrt-mock-factory
description: Generate a deterministic TypeScript mock data factory that feeds a mocked API in a visual regression test, so toHaveScreenshot sees identical data on every run. Analyses the target view first (route, page object, network calls, rendering code) to find out which data it needs, then runs a determinism review (hidden randomness, time or environment dependence), saves the factory to src/mocks/ only if the review passes, and returns the TypeScript code block (interface + factory with every value hardcoded), a one-line determinism test and the JSON review report. Also use it to review an existing mock factory for determinism. Use whenever someone asks for mock data, fixtures, a data factory, stubbed or frozen API responses, or page.route data for a view or VRT test, or wants to stop API data from making screenshots flaky, even if they don't say "factory".
---

# VRT mock data factory

Goal: data that renders **the same pixels on every run, on every machine, on any day**. Zero tolerance means one
changed character fails the screenshot, so nothing in the data may be computed at run time.

Input: a view (`/activity`, `activity`, `tests/activity.spec.ts`). If no view is named and the conversation
doesn't make it obvious, ask which one.

## 1. Analyse the view

Work from evidence. A guessed field name renders as an empty cell or `undefined`, and the screenshot then
freezes a broken page.

1. Find the route: the page object's `path` in `src/pages/`, and the spec if one exists. A view may have neither.
2. Record what it requests. Open it with Playwright MCP in a fresh context, with a `request` listener attached
   before `goto`, and collect `fetch`, `xhr` and `eventsource` requests plus WebSocket traffic. Dev-server
   module imports and the hot-reload socket are not API calls. Also try the controls that load more data
   (pagination, filters, tabs, search).
3. For each API call, read the real response (`page.request.get`): top-level shape (bare array or wrapper
   object), item count, field names, types, nullable and optional fields, enum values, ID and date formats,
   units (such as cents). Look at all items, not only the first.
4. Compare it with the rendered DOM to learn how each field shows up: sorting, grouping, truncation, formatting,
   relative time, images, links into other data (an `artworkId` that must exist elsewhere). One response doesn't
   show every enum value or optional field, so check the app's rendering code too when the dev server serves it.

**If the view makes no API call**, stop. Its data comes from bundled files or is generated in the browser, and a
mocked API would change nothing. Say where the changing values come from and point to the `vrt-mask-analysis`
skill or `page.clock`. Never invent an endpoint. If the user supplies the contract of a planned API, build from
that contract.

The app changes, so check the network every time instead of relying on which views called an API before.

If the app can't be reached and the user gave no contract or sample response, ask for one.

## 2. Design the data

The interface describes **one item as the API returns it**: raw values (`priceCents: 12000`,
`createdAt: '2026-01-15T08:00:00Z'`), not what the screen shows. Narrow enum fields to a union of literals. Use
named unions or nested interfaces in the same block when needed. If the response wraps the array in an object,
the factory still returns the array and the test builds the wrapper.

Every value is a literal written out in the source:

- No `Math.random`, `crypto.randomUUID`, `crypto.getRandomValues`, `Date.now`, `new Date`, `performance.now`
  or faker-like libraries, seeded ones included: a library upgrade can change their output.
- No computed values: no `Array.from`, `map` or loops that build items, no index-based IDs, no interpolated
  strings, no date arithmetic, no `toLocaleString` or `Intl`, no environment variables, no file or network reads,
  no spreading data imported from elsewhere. Writing each object out is longer, but a reader sees exactly what
  the screenshot contains, and changing one item can't change another.
- Dates are ISO 8601 UTC strings chosen against the tests' fixed time, `2026-01-15T10:00:00Z` (`FIXED_TIME` in
  `src/support/environment.mts`; read it, in case it changed). Use past values unless the view needs future ones.
  For relative labels, keep each value clearly inside its bucket (3 hours ago, not 59 minutes 59 seconds).
- IDs are readable and fixed (`act-001`) in the real format, and unique. References point to IDs that exist.
- Images are static assets the app already serves, using paths seen in the real response, or inline `data:`
  URIs. Remote image services and external URLs can change or load late.
- Use invented people, emails and numbers. Don't copy tokens or personal data out of a real response.

**Choose data that exercises the layout.** Provide at least as many items as the first screen of the view shows.
Cover every enum value and each visual variant (optional field present and absent). Include one realistic long
text so wrapping or truncation is in the picture. Put the most important variants first, because `slice(count)`
keeps only the start. Keep the order stable and, if the view sorts, write the items in the displayed order with no
tied sort keys.

## 3. Write the factory

Shape (names follow the view's data):

```ts
export interface ActivityMock {
  id: string;
  type: 'bid' | 'sale';
  createdAt: string;
}

export function createActivityMocks(count?: number): ActivityMock[] {
  const items: ActivityMock[] = [
    { id: 'act-001', type: 'bid', createdAt: '2026-01-15T08:00:00Z' },
    { id: 'act-002', type: 'sale', createdAt: '2026-01-14T10:00:00Z' },
  ];
  return items.slice(0, count);
}
```

- The array lives **inside** the function, so each call returns new objects and a test that mutates one can't
  affect the next call.
- `slice(0, count)` returns the first `count` items. Without `count` it returns all of them, and `0` returns
  none, which is useful for the empty state.
- No imports, so the block can be pasted into any file.
- No comments in the code (project rule). Biome style: 2 spaces, single quotes, semicolons, trailing commas,
  line width 120.

## 4. Check before answering

Put the block in a file in the scratchpad directory, not in the repo, and check that:

- it passes the TypeScript compiler in strict mode

The two screenshot checks below only mean something under the tests' own conditions:

- **Project options:** run `node scripts/print-project-options.mjs` and use the printed `projects.<name>` for
  `desktop-light`, `desktop-dark` and `mobile-light`, with `fixedTime` and `fontsDir`. Never type viewports or
  user agents by hand. For a locale spec, use the matching `locale-*` options and select the app language as the
  spec does.
- **Fonts:** pin them in every context before `goto`, with `pinWebFonts` and `assertFontsPinned` from
  `src/support/environment.mts`. The MCP sandbox can't import modules: there, copy the `pinFonts` routes from
  step 3 of the `vrt-baseline-stability` skill. Live Google Fonts can switch builds between contexts, which looks
  like unstable data.
- **Browser:** compare screenshots in a headless browser, like the test run. A visible scrollbar can shift the
  layout.

Check, in each of those projects, that:

- with `page.route` fulfilling the endpoint from the factory, and the page clock fixed before `goto`
  (`page.clock.setFixedTime` or the page object's `fixDate()`), the view shows the expected items with no
  `undefined`, `NaN`, `Invalid Date` or broken images
- two fresh contexts give byte-identical full-page screenshots

Fix the data if a check fails. If something other than the mocked data differs between the screenshots, the
factory can't fix it. Report that as described below.

Fixed data doesn't freeze the clock: relative labels and the footer year still need `fixDate()` or
`freezeClock()` in the test.

## 5. Determinism review

Review the factory **before** it goes into the project. This is a hunt for hidden randomness and hidden
dependence on time or environment, so assume something slipped in and try to find it. Review the exact file that
would be saved, in all three ways below. Each catches things the others miss.

### 5a. Read every line

A search only finds names you thought of. Read the whole file, including module-level code and default
parameters, and ask of each value: could this differ on another call, day, machine or time zone?

| Hunt for            | Examples                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------- |
| randomness          | `Math.random`, `crypto.randomUUID`, `getRandomValues`, `randomInt`, `uuid()`, `nanoid()`, faker, chance |
| current time        | `new Date()`, `Date()`, `Date.now`, `performance.now`, `process.hrtime`, `Temporal.Now`                 |
| derived time        | `new Date(...)` with arithmetic, offsets from `FIXED_TIME`, `getHours`, `getDay`, `getTimezoneOffset`   |
| locale and machine  | `toLocale*`, `Intl`, `localeCompare`, `process.env`, `process.platform`, `navigator`, `window`          |
| outside data        | imports, `require`, `fetch`, file reads, spreading data defined elsewhere                               |
| computed values     | `Array.from`, `map`, loops, interpolated or concatenated strings, getters, index-based IDs              |
| shared state        | arrays or objects outside the function, counters, caches, in-place `sort` or `splice` on shared data    |
| unstable order      | random or tied sort keys, order taken from an outside object or set, async results                      |
| disguised calls     | aliases (`const r = Math.random`), bracket access (`Math['random']`), helpers that wrap any call above  |
| changing resources  | `http` URLs, remote image or avatar services, expiring or signed URLs, cache-busting query strings      |

### 5b. Search

Search the file for the names in the table. Judge each hit: a word inside a text value (a title containing
"now") isn't a call.

### 5c. Run it with the sources blocked

```
node .claude/skills/vrt-mock-factory/scripts/determinism-check.mjs <factory.ts> <factoryName>
```

The script makes a fixed list of randomness, clock, locale and network functions throw, along with the factory's
reads of `process` settings (such as `env` and `platform`) and `navigator`. It then calls the factory
in two separate processes with different time zones and language settings. It checks that the serialized output
is byte-identical across calls and processes, that calls share no objects, that mutating one result doesn't
change the next, that `slice` returns the first N, and that the file imports nothing. It exits with code 1 if
anything fails and prints which calls were trapped.

`toEqual` alone isn't enough: calls made milliseconds apart agree even when a value depends on today's date, and
`toEqual` ignores differences such as key order. A passing script isn't enough either: it can't see a remote
image URL, a call in a branch that didn't run, or a source that isn't on its list.

### Report

```json
{
  "deterministic": false,
  "violations": [
    { "location": "createdAt, items[2], line 31", "call": "new Date()", "fix": "'2026-01-15T00:00:00.000Z'" }
  ],
  "unit_test": "const a = createActivityMocks(); const b = createActivityMocks(); const c = createActivityMocks(); expect(a).toEqual(b); expect(b).toEqual(c); expect(a).toEqual(c);"
}
```

- `deterministic`: `true` only when `violations` is empty **and** repeated calls return byte-identical data (the
  script passed).
- `violations`: one entry per offending place, `[]` when there are none. A failed script check without an
  offending call (shared objects, broken `slice`) is a violation too: name the check in `call`.
  - `location`: the field or line, with the item when there are several
  - `call`: the offending code as written
  - `fix`: the hardcoded replacement as a literal, ready to paste. Where no single literal applies (shared
    state), give the smallest code change.
- Prefer a fixed replacement over a mask. Mock data is under our control, so freeze it at the source. A mask
  only hides the value, along with any real regression in that spot. Never recommend a mask as a `fix`.
- `unit_test`: one line that calls the factory three times and compares the results, with the real factory name.
  Write separate `expect` calls: `expect(a).toEqual(b).toEqual(c)` fails, because `toEqual` returns nothing.

The report is about the factory only. A page clock that isn't fixed or an unstable element outside the mocked
data isn't a violation. It belongs in the warning sentence in step 7.

Save the JSON to `analysis-json/vrt-mock-factory/<item>-<timestamp>.json`, like the other analysis skills:

- `<item>`: the same name as in the factory file (`artworkMocks.ts` → `artwork`)
- `<timestamp>`: now in UTC, filename-safe with milliseconds (e.g. `2026-11-29T16-05-12-345Z`):
  `node -e "console.log(new Date().toISOString().replace(/[:.]/g,'-'))"`

Check the file parses
(`node -e "JSON.parse(require('fs').readFileSync(process.argv[1],'utf8'))" <file>`).
`analysis-json/` is git-ignored: never commit it.

### When the review fails

- **A draft you just wrote:** save the failed report, apply the fixes to the scratchpad draft, then repeat step 4
  and this whole review, saving a new report. The factory moves on only with a passing report. If it still fails,
  stop and return the failing report.
- **An existing factory, or code the user supplied:** report only. Don't change it unless the user asks.

## 6. Save the factory

Save only after the latest report says `"deterministic": true`. Then always save the factory in the project,
without waiting to be asked. A factory that exists only in the chat or the scratchpad is lost, and a test can't
import it. If the file changes after the review, review it again.

- Path: `src/mocks/<item>Mocks.ts`, camelCase, named after one item of the data, not the route:
  `createArtworkMocks` for `/gallery` goes to `src/mocks/artworkMocks.ts`. One factory per file.
- The file holds exactly what goes in the answer's code block. Copy the checked file instead of retyping it, so
  the saved code is the code that passed steps 4 and 5.
- If the file already exists, read it first. Find out whether anything imports it (search `tests/` and `src/`).
  If something does, changed data can break its baselines: show what would change and ask before overwriting.
  If nothing does, overwrite it. If it already matches, leave it alone.
- Run `npm run validate` after saving. Fix any failure in the factory, then repeat steps 4 and 5 and copy it
  again.
- Update `CLAUDE.md` in the same change, because it's a living document: add a Changelog entry naming the file,
  factory and endpoint, and keep the `src/mocks/` line in the directory layout accurate.

If the skill stopped at step 1 (no API call), there is no factory, so save nothing.

Saving covers the factory and `CLAUDE.md` only. Don't wire the factory into specs or page objects, update
baselines or commit unless the user asks.

## 7. Output

With a passing review, return exactly these, in this order:

1. One `ts` code block holding the interface and the factory, and nothing else.
2. One line directly after it that proves determinism: the report's `unit_test`, using the real factory name.
   It calls the factory three times and uses `toEqual` three times:

`const a = createActivityMocks(); const b = createActivityMocks(); const c = createActivityMocks(); expect(a).toEqual(b); expect(b).toEqual(c); expect(a).toEqual(c);`

3. The determinism report from step 5 in a `json` block, exactly as saved.
4. `Saved: src/mocks/<item>Mocks.ts`. If you're waiting for permission to overwrite, write `Not saved:` with the
   reason and the question instead.
5. `Saved: analysis-json/vrt-mock-factory/<file>.json`

With a failing review, leave out the code block and its line, so an unstable draft can't be mistaken for a
finished factory. Return the JSON report, one `Not saved:` line with the reason, and the report's `Saved:` line.

Add no introduction, explanation or wiring code. The one exception: if the screenshot would still be unstable
or a step 4 check couldn't run, add one short sentence at the end saying so, because a bare code block would
suggest the screenshot is safe.
