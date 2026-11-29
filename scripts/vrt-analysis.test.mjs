// Regression tests for the VRT analysis tooling: scripts/vrt-results.mjs and .claude/hooks/vrt-post-test.mjs.
// Runs against fixture reports (VRT_RESULTS_FILE), never against real test results. Run: npm run test:tooling

import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, test } from 'node:test';

const root = resolve(import.meta.dirname, '..');
const resultsScript = resolve(root, 'scripts/vrt-results.mjs');
const hookScript = resolve(root, '.claude/hooks/vrt-post-test.mjs');
const dir = mkdtempSync(join(tmpdir(), 'vrt-tooling-'));

// --- fixture builders ---------------------------------------------------------------------------------
const shot = (name, pixels) => ({
  message: `Error: expect(page).toHaveScreenshot(expected) failed\n\n  ${pixels} pixels (ratio 0.01 of all image pixels) are different.\n\n  Snapshot: ${name}.png\n\nCall log:\n  - x`,
});
const triple = (name) => [
  { name: `${name}-expected.png`, path: join(root, `baselines/x.spec.ts/${name}-chromium.png`) },
  { name: `${name}-actual.png`, path: join(root, `test-results/x/${name}-actual.png`) },
  { name: `${name}-diff.png`, path: join(root, `test-results/x/${name}-diff.png`) },
];
const spec = (title, testStatus, resultStatus, errors, attachments) => ({
  file: 'x.spec.ts',
  title,
  tests: [{ projectName: 'chromium', status: testStatus, results: [{ status: resultStatus, errors, attachments }] }],
});

const reports = {
  visual: [spec('visual diff', 'unexpected', 'failed', [shot('page', 200)], triple('page'))],
  multi: [
    spec('two soft diffs', 'unexpected', 'failed', [shot('a', 12), shot('b', 40000)], [...triple('a'), ...triple('b')]),
  ],
  missingBaseline: [
    spec(
      'new snapshot',
      'unexpected',
      'failed',
      [
        {
          message:
            "Error: A snapshot doesn't exist at C:\\repo\\baselines\\x.spec.ts\\new-chromium.png, writing actual.",
        },
      ],
      [{ name: 'new-actual.png', path: join(root, 'test-results/x/new-actual.png') }],
    ),
  ],
  expectedFail: [spec('known bug', 'expected', 'failed', [shot('page', 5)], triple('page'))],
  interrupted: [spec('ctrl+c', 'unexpected', 'interrupted', [], [])],
  passing: [spec('ok', 'expected', 'passed', [], [])],
};

const writeReport = (name, specs, { ageMs = 0 } = {}) => {
  const file = join(dir, `${name}.json`);
  writeFileSync(file, JSON.stringify({ stats: { startTime: new Date().toISOString() }, suites: [{ specs }] }));
  if (ageMs) {
    const t = new Date(Date.now() - ageMs);
    utimesSync(file, t, t);
  }
  return file;
};

const results = (file) =>
  JSON.parse(
    execFileSync(process.execPath, [resultsScript], {
      env: { ...process.env, VRT_RESULTS_FILE: file },
      encoding: 'utf8',
    }),
  );

const hook = (command, file, toolInput = {}) => {
  const payload = { hook_event_name: 'PostToolUse', tool_name: 'Bash', tool_input: { command, ...toolInput } };
  const out = execFileSync(process.execPath, [hookScript], {
    input: JSON.stringify(payload),
    env: { ...process.env, VRT_RESULTS_FILE: file },
    encoding: 'utf8',
  });
  return out ? JSON.parse(out).hookSpecificOutput.additionalContext : '';
};

// --- vrt-results.mjs ------------------------------------------------------------------------------------
describe('vrt-results.mjs', () => {
  test('visual failure: snapshot triple with exact pixel count', () => {
    const r = results(writeReport('visual', reports.visual));
    assert.equal(r.visualFailed, 1);
    assert.equal(r.failures[0].kind, 'visual');
    assert.equal(r.failures[0].snapshots[0].diffPixels, 200);
    assert.match(r.failures[0].snapshots[0].diff, /page-diff\.png$/);
  });

  test('several screenshot failures in one test: pixel count per snapshot', () => {
    const [f] = results(writeReport('multi', reports.multi)).failures;
    assert.deepEqual(
      f.snapshots.map((s) => [s.snapshot, s.diffPixels]),
      [
        ['a.png', 12],
        ['b.png', 40000],
      ],
    );
  });

  test('missing baseline is its own kind, not visual', () => {
    const r = results(writeReport('missing', reports.missingBaseline));
    assert.equal(r.failures[0].kind, 'missing-baseline');
    assert.equal(r.visualFailed, 0);
  });

  test('test.fail(), interrupted and passing tests are not failures', () => {
    for (const name of ['expectedFail', 'interrupted', 'passing']) {
      assert.equal(results(writeReport(name, reports[name])).failed, 0, name);
    }
  });

  test('unreadable results file: exit code 3', () => {
    const file = join(dir, 'broken.json');
    writeFileSync(file, '{"suites": [');
    const r = spawnSync(process.execPath, [resultsScript], { env: { ...process.env, VRT_RESULTS_FILE: file } });
    assert.equal(r.status, 3);
  });

  test('no results file: exit code 2', () => {
    const r = spawnSync(process.execPath, [resultsScript], {
      env: { ...process.env, VRT_RESULTS_FILE: join(dir, 'none.json') },
    });
    assert.equal(r.status, 2);
  });
});

// --- vrt-post-test.mjs (hook) ------------------------------------------------------------------------------
describe('vrt-post-test.mjs hook', () => {
  const visual = writeReport('hook-visual', reports.visual);

  test('fires for real test runs with visual diffs', () => {
    for (const cmd of [
      'npx playwright test',
      'npm test',
      'npm run test:headed',
      'cd /c/repo && npx playwright test tests/about.spec.ts 2>&1 | tail -5',
      'npx playwright test --update-snapshots=none',
      'CI=1 npx playwright test',
    ]) {
      const ctx = hook(cmd, visual);
      assert.match(ctx, /1 visual failure\(s\)/, cmd);
      assert.match(ctx, /x\.spec\.ts › page\.png \[200 px different\]/, cmd);
      assert.match(ctx, /AskUserQuestion/, cmd);
    }
  });

  test('silent for commands that only mention the runner', () => {
    for (const cmd of [
      'grep -rn "npx playwright test" CLAUDE.md',
      "Select-String -Path CLAUDE.md -Pattern 'npm test'",
      'echo npm test',
      'git status',
    ]) {
      assert.equal(hook(cmd, visual), '', cmd);
    }
  });

  test('silent for help, list, UI mode and baseline updates', () => {
    for (const cmd of [
      'npx playwright test --help',
      'npx playwright test --list',
      'npx playwright test --ui',
      'npm run test:ui',
      'npm run test:update',
      'npx playwright test -u',
      'npx playwright test --update-snapshots',
      'npx playwright test --update-snapshots=all',
    ]) {
      assert.equal(hook(cmd, visual), '', cmd);
    }
  });

  test('silent when results are from an earlier run (stale)', () => {
    const stale = writeReport('hook-stale', reports.visual, { ageMs: 10 * 60 * 1000 });
    assert.equal(hook('npx playwright test', stale), '');
  });

  test('silent for missing baselines and non-visual failures only', () => {
    assert.equal(hook('npx playwright test', writeReport('hook-missing', reports.missingBaseline)), '');
  });

  test('background run: reminds to check results when it finishes', () => {
    const ctx = hook('npx playwright test', visual, { run_in_background: true });
    assert.match(ctx, /running in the background/);
    assert.match(ctx, /vrt-results\.mjs/);
  });

  test('--reporter override without fresh results: explains why diffs were not detected', () => {
    const ctx = hook('npx playwright test --reporter=line', join(dir, 'none.json'));
    assert.match(ctx, /--reporter/);
  });
});
