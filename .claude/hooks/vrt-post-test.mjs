import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..', '..');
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

const RUNNER =
  /^(?:(?:npx|pnpm\s+exec|yarn)\s+(?:--?\S+\s+)*)?playwright\s+test(?=\s|$)|^npm\s+(?:test|t|run\s+(?:test|test:headed))(?=\s|$)/;
const NOT_A_COMPARISON = /(?:^|\s)(?:--help|-h|--list|--ui|-u|--update-snapshots(?:=(?:all|changed))?)(?=\s|$)/;

const command = String(input?.tool_input?.command ?? '');
const runSegment = command
  .split(/&&|\|\||[;|\n]/)
  .map((s) => s.trim().replace(/^(?:\w+=\S*\s+)+/, ''))
  .find((s) => RUNNER.test(s));
if (!runSegment || NOT_A_COMPARISON.test(runSegment)) process.exit(0);

const askLines = [
  'REQUIRED NEXT STEP: before doing anything else, use AskUserQuestion to ask the user whether they want',
  'these VRT results analysed. If yes, follow .claude/skills/vrt-analyze/SKILL.md (invoke the vrt-analyze',
  'skill). If no, just summarise the failures. Never update baselines without the user asking.',
];

if (input?.tool_input?.run_in_background === true) {
  emit([
    'The VRT suite is running in the background, so there are no results yet. When it finishes, run',
    '`node scripts/vrt-results.mjs`. If `visualFailed` > 0, then:',
    ...askLines,
  ]);
}

let results;
try {
  const out = execFileSync(process.execPath, [resolve(root, 'scripts/vrt-results.mjs')], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  results = JSON.parse(out);
} catch {
  results = null;
}

const fresh = results && Date.now() - Date.parse(results.writtenAt) <= MAX_RESULTS_AGE_MS;
if (!fresh) {
  if (/(?:^|\s)--reporter(?:[=\s]|$)/.test(runSegment)) {
    emit([
      'This test run used --reporter, which replaces the configured reporters, so test-results/results.json',
      'was not written and visual diffs could not be detected automatically. If the output shows screenshot',
      'failures, ask the user whether they want them analysed; for analysis, rerun without --reporter.',
    ]);
  }
  process.exit(0);
}

const visual = results.failures.filter((f) => f.kind === 'visual');
if (visual.length === 0) process.exit(0);

const list = visual.flatMap((f) =>
  f.snapshots.map((s) => `- ${f.project} › ${f.spec} › ${s.snapshot} [${s.diffPixels ?? '?'} px different]: ${s.diff}`),
);

emit([
  `VRT run finished with ${list.length} visual failure(s) (baseline/actual/diff images in test-results/):`,
  ...list,
  '',
  ...askLines,
]);
