import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const CHILD_FLAG = '--child';
const MODULE_COPY = 'factory.mts';
const ENVIRONMENTS = [
  { TZ: 'UTC', LANG: 'en_US.UTF-8' },
  { TZ: 'Pacific/Kiritimati', LANG: 'de_DE.UTF-8' },
];

const installTraps = (trapped) => {
  const trap = (name) =>
    function trappedCall() {
      trapped.add(name);
      throw new Error(`nondeterministic call: ${name}`);
    };
  const replace = (target, key, name) =>
    Object.defineProperty(target, key, { value: trap(name), configurable: true, writable: true });

  replace(Math, 'random', 'Math.random');
  replace(performance, 'now', 'performance.now');
  replace(process, 'hrtime', 'process.hrtime');
  replace(globalThis.crypto, 'randomUUID', 'crypto.randomUUID');
  replace(globalThis.crypto, 'getRandomValues', 'crypto.getRandomValues');
  replace(globalThis, 'fetch', 'fetch');
  for (const method of ['localeCompare', 'toLocaleUpperCase', 'toLocaleLowerCase']) {
    replace(String.prototype, method, method);
  }
  const typedArrayPrototype = Object.getPrototypeOf(Uint8Array.prototype);
  for (const prototype of [
    Number.prototype,
    BigInt.prototype,
    Array.prototype,
    typedArrayPrototype,
    Object.prototype,
  ]) {
    replace(prototype, 'toLocaleString', 'toLocaleString');
  }
  const blockFactoryReads = (target, key, name) => {
    const original = target[key];
    Object.defineProperty(target, key, {
      get() {
        if (new Error().stack.includes(MODULE_COPY)) trap(name)();
        return original;
      },
      configurable: true,
    });
  };
  for (const key of ['env', 'platform', 'arch', 'pid', 'version', 'versions', 'argv', 'cwd', 'uptime']) {
    blockFactoryReads(process, key, `process.${key}`);
  }
  blockFactoryReads(process, 'getBuiltinModule', 'process.getBuiltinModule');
  blockFactoryReads(globalThis, 'navigator', 'navigator');
  const FakeDate = trap('Date');
  for (const key of ['now', 'parse', 'UTC']) FakeDate[key] = trap(`Date.${key}`);
  globalThis.Date = FakeDate;
  globalThis.Intl = new Proxy({}, { get: (_, key) => trap(`Intl.${String(key)}`)() });
};

const scramble = (value) => {
  if (value === null || typeof value !== 'object') return;
  for (const key of Object.keys(value)) {
    if (value[key] !== null && typeof value[key] === 'object') scramble(value[key]);
    else value[key] = 'scrambled';
  }
  if (Array.isArray(value)) value.push('scrambled');
};

const collectObjects = (value, found = new Set()) => {
  if (value !== null && typeof value === 'object') {
    found.add(value);
    for (const child of Object.values(value)) collectObjects(child, found);
  }
  return found;
};

const runChild = async (file, exportName) => {
  const trapped = new Set();
  const result = { trapped: [], error: null };
  installTraps(trapped);
  try {
    const factory = (await import(pathToFileURL(file).href))[exportName];
    if (typeof factory !== 'function') throw new Error(`no exported function ${exportName}`);
    const calls = [factory(), factory(), factory()];
    const serialized = calls.map((items) => JSON.stringify(items));
    const baseline = JSON.parse(serialized[0]);
    const firstObjects = collectObjects(calls[0]);
    result.itemCount = calls[0].length;
    result.identicalAcrossCalls = new Set(serialized).size === 1;
    result.sharesReferences = [...collectObjects(calls[1])].some((object) => firstObjects.has(object));
    scramble(calls[0]);
    result.unaffectedByMutation = JSON.stringify(factory()) === serialized[0];
    result.sliceReturnsFirstN =
      factory(0).length === 0 &&
      [1, 2, baseline.length].every((count) =>
        isDeepStrictEqual(JSON.parse(JSON.stringify(factory(count))), baseline.slice(0, count)),
      );
    result.sha256 = createHash('sha256').update(serialized[0]).digest('hex');
  } catch (error) {
    result.error = error.message;
  }
  result.trapped = [...trapped];
  process.stdout.write(JSON.stringify(result));
};

const runInEnvironments = (file, exportName) => {
  const workDir = mkdtempSync(join(tmpdir(), 'determinism-'));
  const moduleCopy = join(workDir, MODULE_COPY);
  copyFileSync(file, moduleCopy);
  try {
    return ENVIRONMENTS.map((environment) => {
      const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url), CHILD_FLAG, moduleCopy, exportName], {
        env: { ...process.env, ...environment },
        encoding: 'utf8',
      });
      try {
        return JSON.parse(child.stdout);
      } catch {
        return { trapped: [], error: child.stderr.trim() || `child exited with ${child.status}` };
      }
    });
  } finally {
    rmSync(workDir, { recursive: true, force: true });
  }
};

const runParent = (file, exportName) => {
  const runs = runInEnvironments(file, exportName);
  const imports = readFileSync(file, 'utf8')
    .split('\n')
    .filter((line) => /^\s*import\b|\brequire\s*\(|\bimport\s*\(/.test(line));
  const identicalAcrossProcesses = Boolean(runs[0].sha256) && runs[0].sha256 === runs[1].sha256;
  const passed =
    imports.length === 0 &&
    identicalAcrossProcesses &&
    runs.every(
      (run) =>
        !run.error &&
        run.trapped.length === 0 &&
        run.identicalAcrossCalls &&
        !run.sharesReferences &&
        run.unaffectedByMutation &&
        run.sliceReturnsFirstN,
    );
  console.log(JSON.stringify({ passed, identicalAcrossProcesses, imports, runs }, null, 2));
  process.exitCode = passed ? 0 : 1;
};

const args = process.argv.slice(2);
if (args[0] === CHILD_FLAG) {
  await runChild(args[1], args[2]);
} else if (args.length === 2) {
  runParent(resolve(args[0]), args[1]);
} else {
  console.error('Usage: node determinism-check.mjs <factory.ts> <exportName>');
  process.exitCode = 2;
}
