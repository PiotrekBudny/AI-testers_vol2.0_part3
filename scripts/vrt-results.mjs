import { existsSync, readFileSync, statSync } from 'node:fs';
import { relative, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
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

const ANSI_ESCAPE = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, 'g');
const stripAnsi = (s = '') => s.replace(ANSI_ESCAPE, '');
const rel = (p) => (p ? relative(root, p).replaceAll('\\', '/') : null);
const firstPart = (message) => message.split('\nCall log:')[0].trim();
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

    const errors = (result.errors?.length ? result.errors : [result.error]).filter(Boolean);
    const messages = errors.map((e) => stripAnsi(e.message));
    const messageFor = (snapshot) => messages.find((m) => m.includes(`Snapshot: ${snapshot}`)) ?? '';

    const byName = new Map(result.attachments.map((a) => [a.name, a.path]));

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
      .filter((s) => s.diff);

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
    console.log(`- [${f.kind}] ${f.project} › ${f.spec} › ${f.test}: ${detail}`);
  }
} else {
  const visualFailed = failures.filter((f) => f.kind === 'visual').length;
  const writtenAt = statSync(resultsFile).mtime.toISOString();
  const summary = { runAt: report.stats?.startTime, writtenAt, total, failed: failures.length, visualFailed };
  console.log(JSON.stringify({ ...summary, failures }, null, 2));
}
