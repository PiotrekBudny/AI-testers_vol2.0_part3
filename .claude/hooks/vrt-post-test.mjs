#!/usr/bin/env node
// Claude Code hook (PostToolUse + PostToolUseFailure on Bash|PowerShell).
// After Claude runs the Playwright suite, if the run produced visual diffs, tell Claude to ask the user
// whether to analyse them (procedure: .claude/skills/vrt-analyze/SKILL.md).
// Prints nothing (= no-op) for any other command, for runs without visual diffs, and for stale results.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..', '..');
// results.json is written when the run ends, and the hook fires right after: anything older is a previous run.
const MAX_RESULTS_AGE_MS = 2 * 60 * 1000;

let input;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}

const emit = (lines) => {
  const additionalContext = lines.join('\n');
  const hookEventName = input.hook_event_name ?? 'PostToolUse';
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName, additionalContext } }));
  process.exit(0);
};

// --- Is this command a real test run? ---------------------------------------------------------------
// Check each shell segment on its own (split on ; && || | and newlines). The segment has to START with the
// runner, so `grep "npx playwright test" CLAUDE.md` or `echo npm test` don't count.
const RUNNER =
  /^(?:(?:npx|pnpm\s+exec|yarn)\s+(?:--?\S+\s+)*)?playwright\s+test(?=\s|$)|^npm\s+(?:test|t|run\s+(?:test|test:headed))(?=\s|$)/;
// Not a comparison run: help/list, UI mode, or a baseline rewrite (=none / =missing still compare, so they count).
const NOT_A_COMPARISON = /(?:^|\s)(?:--help|-h|--list|--ui|-u|--update-snapshots(?:=(?:all|changed))?)(?=\s|$)/;

const command = String(input?.tool_input?.command ?? '');
const runSegment = command
  .split(/&&|\|\||[;|\n]/)
  .map((s) => s.trim().replace(/^(?:\w+=\S*\s+)+/, '')) // drop leading VAR=value assignments
  .find((s) => RUNNER.test(s));
if (!runSegment || NOT_A_COMPARISON.test(runSegment)) process.exit(0);

const askLines = [
  'REQUIRED NEXT STEP: before doing anything else, use AskUserQuestion to ask the user whether they want',
  'these VRT results analysed. If yes, follow .claude/skills/vrt-analyze/SKILL.md (invoke the vrt-analyze',
  'skill). If no, just summarise the failures. Never update baselines without the user asking.',
];

// --- Background run: results don't exist yet --------------------------------------------------------
if (input?.tool_input?.run_in_background === true) {
  emit([
    'The VRT suite is running in the background, so there are no results yet. When it finishes, run',
    '`node scripts/vrt-results.mjs`. If `visualFailed` > 0, then:',
    ...askLines,
  ]);
}

// --- Read this run's results ------------------------------------------------------------------------
let results;
try {
  const out = execFileSync(process.execPath, [resolve(root, 'scripts/vrt-results.mjs')], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  results = JSON.parse(out);
} catch {
  results = null; // no results file, or unreadable
}

const fresh = results && Date.now() - Date.parse(results.writtenAt) <= MAX_RESULTS_AGE_MS;
if (!fresh) {
  // A CLI --reporter replaces the configured reporters, so results.json isn't written for this run.
  if (/(?:^|\s)--reporter(?:[=\s]|$)/.test(runSegment)) {
    emit([
      'This test run used --reporter, which replaces the configured reporters, so test-results/results.json',
      'was not written and visual diffs could not be detected automatically. If the output shows screenshot',
      'failures, ask the user whether they want them analysed; for analysis, rerun without --reporter.',
    ]);
  }
  process.exit(0); // stale results from an earlier run, or none: stay silent
}

const visual = results.failures.filter((f) => f.kind === 'visual');
if (visual.length === 0) process.exit(0);

const list = visual.flatMap((f) =>
  f.snapshots.map((s) => `- ${f.spec} › ${s.snapshot} [${s.diffPixels ?? '?'} px different]: ${s.diff}`),
);

emit([
  `VRT run finished with ${list.length} visual failure(s) (baseline/actual/diff images in test-results/):`,
  ...list,
  '',
  ...askLines,
]);
