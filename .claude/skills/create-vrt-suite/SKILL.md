---
name: create-vrt-suite
description: Orchestrate the project's VRT skills to build or complete a dependable visual regression suite for one Pixelarium view in en-US, pl-PL and de-DE, with reviewed baselines, audits, stability and failure-detection gates and a dependable or not_dependable report. Use for "create a VRT suite for a page", "run create-vrt-suite on", "write VRT tests for all 3 languages", "build full VRT coverage for a page" or "build a multilingual VRT suite". NOT for a single step (masking, mock data, page object review, stability check, failure analysis), running audits without building a suite, assessing a suite without changing it, thresholds, Page Objects or Playwright fixtures on their own, adding one test or locator, fixing flaky tests, updating baselines, running existing tests, functional end-to-end tests, Playwright config or CI setup, or editing or reviewing this skill.
---

# Create VRT suite

Goal: a suite for one view, in English, Polish and German, that **passes every time the page is unchanged and
fails when it changes**. Green runs only show the first half, so both halves have their own gate.

You are the orchestrator. The other skills in `.claude/skills/` do the specialist work. You decide the order,
carry results from one step to the next, apply their recommendations and judge the gates.

Input: one view (`/payouts`, `gallery`, `StudioPage`). If none is named and the conversation doesn't make it
obvious, ask. For several views, finish one before starting the next.

## How to compose the other skills

Load each one with the Skill tool when its phase starts, and follow its procedure in full. Don't work from
memory of what it does: the skills change. They were written to run alone, so inside this flow:

- **Their output rules end their step, not your turn.** "Return only this JSON" describes the step's result.
  Save the report where the skill says, keep the path, and continue with the next phase without pasting the JSON
  into the chat. Your only final answer is the one in phase 11.
- **This request authorizes the follow-up work they leave to the user:** wiring a mock factory into the page
  object and spec, applying masks, and fixing review or stability findings **in files this suite needs**. While a
  skill is running, its own limits still hold (a review only reviews). Apply fixes afterwards, as your step.
- **It doesn't authorize** the actions listed under "Ask the user first".
- **The post-test hook** asks whether to analyse failed screenshots. When an unexpected failure happens inside
  this flow, analysing it is part of the job: treat the answer as yes and use `vrt-analyze`.
- **Their project lists may say three projects.** A locale spec runs in `locale-en-US`, `locale-pl-PL` and
  `locale-de-DE`. Every probe, selector check and mask screenshot for it uses those options from
  `node scripts/print-project-options.mjs`, selects the app language as the spec does, and applies the same mocks
  and clock setup.
- Run browser steps one at a time. They share one Playwright MCP browser.

## What a suite contains

Read `CLAUDE.md` first: it holds the current conventions, and it wins over this file.

| Spec                          | Runs in                                         | Covers                                                  |
| ----------------------------- | ----------------------------------------------- | ------------------------------------------------------- |
| `tests/<view>.spec.ts`        | `desktop-light`, `desktop-dark`, `mobile-light` | layout across themes and viewports, in English          |
| `tests/<view>.locale.spec.ts` | `locale-en-US`, `locale-pl-PL`, `locale-de-DE`  | per language: screenshot, translated text, ARIA, `lang` |

Both layers are needed. Locale projects are desktop light only, so without the standard spec nothing covers dark
or mobile, and the audits in phase 8 have no images. `tests/payouts.locale.spec.ts` is the model for a locale
spec. Keep an existing spec name (such as `gallery.visual.spec.ts`) instead of adding a duplicate.

Each locale needs more than a screenshot. A baseline accepts whatever was on screen when it was made, including
untranslated text. So assert the translated heading and the view's key labels, statuses and actions against
expected copy in `src/mocks/<view>Copy.ts` (see `payoutCopy.ts`).

## Gates

Keep a task list with one task per phase. Each phase ends in a gate with one status:

- `pass`: the check ran and met its bar, with evidence (a command result, a report path, images you opened)
- `fail`: it ran and didn't
- `not_applicable`: there is nothing to check, with the reason (no API call, so no mock)
- `not_run`: it couldn't run or is waiting for the user

`not_applicable` is for a fact about the view. Time, effort or a broken tool is `not_run`.

**A later change reopens earlier gates.** After editing a mock, mask, page object or spec, repeat each gate whose
evidence the edit affects. Stability and failure detection must describe the final files.

If a fix loop hasn't passed after three rounds, stop looping, record `fail` with what you tried, and continue
with the phases that still give useful evidence.

## 0. Preflight

- The app answers at `http://localhost:5173` (or `BASE_URL`). If not, stop and say so.
- You aren't on `main`. If you are, create `feature/<name>`.
- Note `git status`, so you can tell your changes from earlier ones.
- Inventory what exists for the view: page object, fixture, specs, mocks, baselines, and earlier reports in
  `analysis-json/`. Run existing specs once. **Existing coverage means complete the gaps, not start over.** An old
  report is context only. It isn't gate evidence for this run.

## 1. Discover

With Playwright MCP, open the view in all three languages:

- Select each language with the visible picker (see `LanguagePicker`), and confirm it by a translated heading.
  Set the matching browser locale too. At the mobile width, check where the picker is.
- Record what changes between languages and what stays English, including header, footer, numbers, dates,
  currency and `<html lang>`.
- Record API calls, dynamic values, test ids, interactive states and routes into the view.

**If the view barely translates,** three near-identical English baselines would look like coverage and test
nothing new. Say what you found and ask whether to build the locale layer.

Write a short coverage plan (specs, snapshots, per-locale assertions, states left out and why) and carry on.

## 2. Mock data: `vrt-mock-factory`

Only for views that call an API; otherwise `not_applicable`. Mock first, because frozen data needs no mask, and a
mask hides real regressions. After a passing determinism review, add the route helper in `src/mocks/` and call it
before `goto()`. API data such as names or categories normally stays the same in every language. Check that.

Bar: a passing determinism report.

## 3. Masks: `vrt-mask-analysis`

Run it knowing what phase 2 mocked: values that come from your factory are deterministic, so drop their mask
entries. Apply `must_mask`, and `should_mask` only for data that is still live. Treat `nice_to_mask` as an
unproven risk: leave it out unless phase 9 shows the flakiness.

Then verify the final selectors in the three locale projects too. Translated text changes widths, so check each
masked screenshot by eye.

Bar: every remaining mask has proven evidence, covers only its value, and was checked in all six projects.

## 4. Language audits: `i18n-layout-audit`, `i18n-aria-audit`

Run them **before** creating baselines, so you know which defects a baseline would freeze.

- Layout: all three languages at the baseline widths and the responsive widths the skill names.
- ARIA: two pairwise comparisons, en-US with pl-PL and en-US with de-DE.

Start a defect list, which phase 8 extends. Every confirmed app defect gets one handling:

- `fixme_test`: a separate `test.fixme` with a `bug` annotation that states the correct behaviour. This is the
  project convention. Keep the rest of that locale's checks running.
- `visible_in_baseline`: the screenshot shows the defect. Name it in `CLAUDE.md`. A screenshot can't report a
  defect it already contains, so add a `test.fixme` where a text or semantic assertion can express it.
- `reported_only`: no test can express it reliably. Say why.

Don't fix the app, and don't write an assertion that expects the defect.

Bar: both audits ran and every defect has a handling.

## 5. Write the tests

Follow the page object, fixture, locator, clock, data and no-comments rules in `CLAUDE.md`. In short, check that:

- clock setup and mocks come before `goto()`, and `waitForReady()` waits for real content, not only the network
- every full-page snapshot fixes the date
- each locale test confirms the translated heading before anything else, so a failed language switch can't
  produce an English result under a Polish name
- ARIA tests are tagged `@aria` and cover meaningful content. ARIA matching is partial: it ignores nodes the
  template leaves out, so include every node that matters
- each locale test has its `@locale-xx-XX` tag, or no project picks it up

Bar: `npm run validate` passes.

## 6. Design review: `page-object-review`

Review before creating baselines, while changes are cheap. Fix the violations in code this run created or
changed, then review again. Report violations that were there before and that the suite doesn't depend on, without
widening the change to fix them.

Bar: `approve`, or only those pre-existing violations remain.

## 7. Baselines

Run `npx playwright test <spec> --update-snapshots=missing` for both specs. This creates only what doesn't exist.

Then **open every new image and read every new `.aria.yml`**, one by one. A baseline is the definition of correct,
and nothing later will question it. Look for the wrong language, a loading or empty state, missing or broken
images, elements stuck mid-animation, masks in the wrong place, and defects missing from your list. If two
locales look identical where they should differ, find out why. If anything is wrong, fix the cause, delete only
the baselines **this run created** that are affected, and generate them again.

If an existing baseline no longer matches, don't replace it. Use `vrt-analyze` for screenshots. For changed ARIA
YAML, run `aria-migration-assistant` with the committed file as before and the new tree, saved in the scratchpad,
as after. Then ask the user, with both verdicts. With no changed ARIA baseline, that skill is `not_applicable`.

Bar: every baseline in all six projects exists and you have looked at it.

## 8. Appearance audits: `dark-mode-audit`, `responsive-diff-analyzer`

Run both on the standard spec's snapshots. They judge the app, not the tests. Add bugs to the defect list with a
handling from phase 4, and give each dark mode finding its caveat that contrast is estimated. A difference that is
expected responsive behaviour isn't a defect.

Bar: both ran and every bug has a handling.

## 9. Stability: `vrt-baseline-stability`

Run it on **both** specs, with all repeat runs and the timing probe. For the locale spec, apply the project rule
under "How to compose the other skills" to the probe.

On `stable: false`, fix the cause in this order of preference: freeze the data or clock, wait for the right state,
then mask narrowly. Never use retries, `waitForTimeout` or a looser threshold to get green. Then repeat the whole
check, not only the failed test.

Bar: `stable: true` for both specs, on the final files.

## 10. Failure detection

No other skill does this. Break the page on purpose and confirm that the suite notices. Without this, an
over-wide mask or a weak assertion passes every earlier gate.

Inject each change **in the browser**, by editing a spec temporarily, for example with `page.evaluate` between
`goto()` (or the language switch) and the assertion. Never change the app or a baseline.

| Change to inject                                                    | Must fail                      | In                              |
| ------------------------------------------------------------------- | ------------------------------ | ------------------------------- |
| one character in visible, unmasked text                             | the screenshot test            | all six projects                |
| a static label right next to each mask                              | the screenshot test            | every project where it is shown |
| one asserted translated string, replaced with its English text (for en-US, any other text) | the text assertion | all three locale projects |
| a role or accessible name inside the ARIA template                  | the ARIA test                  | all three locale projects       |
| for a loosened threshold only, the smallest change it must catch    | that screenshot test           | its projects                    |

For each change:

1. Copy the spec to the scratchpad and record `git hash-object <spec>`.
2. Make one temporary edit. Check in the same run that the target exists (an injection that matched nothing makes
   a "passing" result meaningless).
3. Run `npx playwright test <spec> --retries=0 --workers=1 --update-snapshots=none --reporter=list`, with `-g`
   to select the test. `--update-snapshots=none` writes no baseline, and `--reporter=list` keeps these
   deliberate failures out of `results.json`. The post-test hook then notes that it couldn't check for diffs.
   These failures are the expected result, so don't stop to analyse them. In the final answer, say that they were
   deliberate and offer analysis there.
4. Read the failure. It counts only if the **intended assertion** failed for the injected reason. A type error,
   timeout or missing locator proves nothing.
5. Restore the copy at once, and check that the hash matches the recorded one.

After the last one, check that `git status` shows no baseline changes beyond phase 7, then run both specs
unmodified once more.

If a change goes unnoticed, the test is too weak: narrow the mask or strengthen the assertion, which reopens the
earlier gates.

Bar: every injected change was caught for the right reason, and the restored specs pass.

## 11. Close out

1. `npm run validate`, then a final run of both specs.
2. Update `CLAUDE.md` in the same change: layout, conventions and exceptions, known defects, Changelog.
3. Save the report to `analysis-json/create-vrt-suite/<view>-<timestamp>.json` (`<timestamp>`:
   `node -e "console.log(new Date().toISOString().replace(/[:.]/g,'-'))"`), and check that it parses.
   `analysis-json/` is git-ignored.

```json
{
  "view": "/payouts",
  "specs": ["tests/payouts.spec.ts", "tests/payouts.locale.spec.ts"],
  "gates": [{ "phase": "9 stability", "status": "pass", "evidence": "", "reports": [] }],
  "known_defects": [{ "observation": "", "projects": [], "found_by": "", "handling": "fixme_test" }],
  "not_covered": ["<state or behaviour without a test, and why>"],
  "open_decisions": ["<what the user has to decide>"],
  "verdict": "dependable | not_dependable"
}
```

`gates` has one entry per phase from 0 to 11. `verdict` is `dependable` only when every gate is `pass` or
`not_applicable`. App defects with a handling don't block it. Don't soften a gate to reach the verdict: an honest
`not_dependable` with a named reason is useful, and a false `dependable` isn't.

Answer in the user's language, briefly: the verdict first, then a gate table, the known defects, what isn't
covered, the decisions waiting for the user, and the report path. Don't paste the sub-reports.

## Ask the user first

Prepare the evidence, finish the work that doesn't depend on the answer, then ask:

- replacing or deleting a baseline that existed before this run
- loosening a threshold, or masking anything the mask analysis didn't prove dynamic
- overwriting a mock factory that something imports
- committing or pushing. When asked to commit, keep `baseline:` commits separate from code

## Maintaining the composed skills

`skill-trigger-review` isn't a step in building a suite, because it reviews skill descriptions and not tests. Use
it when the user asks to change the description of this skill or of a composed one, so that this flow's neighbours
don't start firing on each other's requests. When a composed skill changes its inputs, outputs or limits, check
that the phase using it is still right.
