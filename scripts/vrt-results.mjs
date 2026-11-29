#!/usr/bin/env node
// Lists failed tests from the last Playwright run, with baseline/actual/diff image paths per snapshot.
// Source: test-results/results.json (JSON reporter, see playwright.config.ts).
//
// Usage: node scripts/vrt-results.mjs [--summary]
//   (default)  JSON: { runAt, writtenAt, total, failed, visualFailed, failures: [...] }
//   --summary  One line per failure, for humans
//
// failure.kind:
//   visual            snapshot mismatch: baseline/actual/diff images available
//   missing-baseline  no baseline yet (first run of a new snapshot): nothing to compare
//   non-visual        timeout, locator or assertion error without screenshot images
//
// Only unexpected failures are listed (Playwright test.status === 'unexpected'): tests marked
// test.fail(), skipped, flaky-but-passed and interrupted (Ctrl+C) runs are left out.
//
// Exit codes: 0 = report printed (even if tests failed), 2 = no results file, 3 = results file unreadable.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
// VRT_RESULTS_FILE overrides the location (used by scripts/vrt-analysis.test.mjs fixtures).
const resultsFile = resolve(root, process.env.VRT_RESULTS_FILE ?? 'test-results/results.json');

if (!existsSync(resultsFile)) {
  console.error(`No results file at ${relative(root, resultsFile)}. Run the tests first.`);
  process.exit(2);
}

let report;
try {
  report = JSON.parse(readFileSync(resultsFile, 'utf8'));
} catch (error) {
  console.error(`Results file ${relative(root, resultsFile)} is unreadable (interrupted run?): ${error.message}`);
  process.exit(3);
}

// biome-ignore lint/suspicious/noControlCharactersInRegex: stripping ANSI color codes on purpose
const stripAnsi = (s = '') => s.replace(/\u001b\[[0-9;]*m/g, '');
const rel = (p) => (p ? relative(root, p).replaceAll('\\', '/') : null);
const firstPart = (message) => message.split('\nCall log:')[0].trim();
// Exact count of differing pixels. (Playwright's printed "ratio" is rounded up, so it's not used.)
const diffPixelsOf = (message) => {
  const m = message.match(/(\d+) pixels \(ratio/);
  return m ? Number(m[1]) : null;
};

const collectSpecs = (suite) => [...(suite.specs ?? []), ...(suite.suites ?? []).flatMap(collectSpecs)];

const failures = [];
let total = 0;

for (const spec of (report.suites ?? []).flatMap(collectSpecs)) {
  for (const test of spec.tests) {
    total++;
    const result = test.results.at(-1);
    if (test.status !== 'unexpected' || !result || result.status === 'interrupted') continue;

    // One test can fail several screenshot assertions (soft asserts): keep every error message.
    const errors = (result.errors?.length ? result.errors : [result.error]).filter(Boolean);
    const messages = errors.map((e) => stripAnsi(e.message));
    const messageFor = (snapshot) => messages.find((m) => m.includes(`Snapshot: ${snapshot}`)) ?? '';

    const byName = new Map(result.attachments.map((a) => [a.name, a.path]));

    // Screenshot attachments come in triples: <name>-expected.png / -actual.png / -diff.png
    const snapshots = [...byName.keys()]
      .filter((n) => n.endsWith('-expected.png'))
      .map((n) => {
        const base = n.slice(0, -'-expected.png'.length);
        const snapshot = `${base}.png`;
        return {
          snapshot,
          diffPixels: diffPixelsOf(messageFor(snapshot)),
          baseline: rel(byName.get(n)),
          actual: rel(byName.get(`${base}-actual.png`)),
          diff: rel(byName.get(`${base}-diff.png`)),
        };
      })
      .filter((s) => s.diff); // without a diff image there's nothing to analyse visually

    const message = messages.map(firstPart).join('\n\n');
    let kind = 'non-visual';
    if (snapshots.length) kind = 'visual';
    else if (/snapshot doesn't exist/i.test(message)) kind = 'missing-baseline';

    failures.push({
      spec: spec.file.replaceAll('\\', '/'),
      test: spec.title,
      project: test.projectName,
      status: result.status,
      kind,
      message,
      snapshots,
    });
  }
}

if (process.argv.includes('--summary')) {
  for (const f of failures) {
    const detail = f.snapshots.length
      ? f.snapshots.map((s) => `${s.diff} (${s.diffPixels ?? '?'} px different)`).join(', ')
      : f.message.split('\n')[0];
    console.log(`- [${f.kind}] ${f.spec} › ${f.test}: ${detail}`);
  }
} else {
  const visualFailed = failures.filter((f) => f.kind === 'visual').length;
  const writtenAt = statSync(resultsFile).mtime.toISOString();
  const summary = { runAt: report.stats?.startTime, writtenAt, total, failed: failures.length, visualFailed };
  console.log(JSON.stringify({ ...summary, failures }, null, 2));
}
