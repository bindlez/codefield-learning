import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// The cache root is read once, when the module is imported, so point it at a
// throwaway directory before importing the runner.
const cacheDirectory = await mkdtemp(join(tmpdir(), 'codefield-cache-'));
process.env.CODEFIELD_EXECUTION_CACHE = cacheDirectory;
const {
  executionCacheStats,
  pruneExecutionCache,
  runLocal,
  warmExecution
} = await import('../server/execution.js');

const withCompilers = process.env.CODEFIELD_TEST_COMPILERS ? {} : { skip: 'set CODEFIELD_TEST_COMPILERS=1 to use the installed toolchains' };

test('the cache keeps the newest entries and deletes the oldest', async () => {
  for (let index = 0; index < 5; index += 1) {
    const file = join(cacheDirectory, `rust-entry-${index}.bin`);
    await writeFile(file, 'x'.repeat(10), 'utf8');
    const time = new Date(Date.now() - (5 - index) * 60_000);
    await utimes(file, time, time);
  }
  const before = await executionCacheStats();
  assert.equal(before.entries, 5);

  const pruned = await pruneExecutionCache({ maxEntries: 2, maxBytes: 1_000_000 });
  assert.equal(pruned.removed, 3);
  assert.equal(pruned.entries, 2);
  assert.deepEqual((await readdir(cacheDirectory)).sort(), ['rust-entry-3.bin', 'rust-entry-4.bin']);
});

test('an empty cache reports zero and ignores staging directories', async () => {
  await mkdir(join(cacheDirectory, 'build-stale'), { recursive: true });
  await pruneExecutionCache({ all: true });
  const stats = await executionCacheStats();
  assert.equal(stats.entries, 0);
  assert.equal(stats.bytes, 0);
  assert.match(stats.path, /codefield-cache-/);
  assert.deepEqual((await readdir(cacheDirectory)).filter(name => name.startsWith('build-')), []);
});

test('a repeated program is served from the warm cache', withCompilers, async () => {
  const code = 'fn main() {\n    println!("warm cache hit");\n}\n';
  const first = await runLocal({ language: 'rust', code });
  assert.equal(first.ok, true, first.stderr || first.error);
  assert.equal(first.phase, 'run');
  assert.equal(first.cached, false);
  assert.ok(first.compileMs > 0, 'a cache miss should report compile time');
  assert.match(first.output, /warm cache hit/);

  const second = await runLocal({ language: 'rust', code });
  assert.equal(second.ok, true);
  assert.equal(second.cached, true);
  assert.equal(second.compileMs, 0);
  assert.match(second.output, /warm cache hit/);
  assert.ok(second.durationMs <= first.durationMs, 'a cache hit should not be slower than the compile');

  const changed = await runLocal({ language: 'rust', code: code.replace('warm cache hit', 'changed source') });
  assert.equal(changed.cached, false);
  assert.match(changed.output, /changed source/);

  const stats = await executionCacheStats();
  assert.ok(stats.entries >= 2);
});

test('a failed compile is never cached', withCompilers, async () => {
  const code = 'fn main() {\n    println!("{}", missing);\n}\n';
  const first = await runLocal({ language: 'rust', code });
  const second = await runLocal({ language: 'rust', code });
  for (const result of [first, second]) {
    assert.equal(result.ok, false);
    assert.equal(result.phase, 'compile');
    assert.equal(result.cached, false);
    assert.ok(result.diagnostics.some(item => item.line === 2), 'diagnostics should survive a repeat failure');
  }
});

test('warming builds one entry per installed toolchain and is reusable', withCompilers, async () => {
  const warmed = await warmExecution();
  assert.equal(warmed.skipped, false);
  assert.ok(warmed.providers >= 1);
  assert.ok(warmed.warmed.some(item => item.language === 'rust' && item.ok));

  const again = await warmExecution();
  assert.ok(again.warmed.some(item => item.language === 'rust' && item.cached), 'a second warm should reuse the cached entry');
});

test('warming can be switched off for constrained machines', async () => {
  const previous = process.env.CODEFIELD_WARM_EXECUTION;
  process.env.CODEFIELD_WARM_EXECUTION = '0';
  try {
    const skipped = await warmExecution();
    assert.equal(skipped.skipped, true);
    assert.deepEqual(skipped.warmed, []);
  } finally {
    if (previous === undefined) delete process.env.CODEFIELD_WARM_EXECUTION;
    else process.env.CODEFIELD_WARM_EXECUTION = previous;
  }
});
