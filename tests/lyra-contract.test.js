import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {readFile, readdir, stat} from 'node:fs/promises';
import {join} from 'node:path';
import {
  VOICE_PROVIDER_SCHEMA,
  createVoiceProviderRegistry,
  installVoiceProviderBridge,
} from '../src/voice-recognition.js';
import {
  activeArtifact,
  appRoot,
  artifactFile,
  lyraRoot,
  projectRoot,
  readArtifact,
  readJson,
  statusPath,
} from './lyra-fixture.js';

const active = await activeArtifact();
const allowlistedFiles = [artifactFile, `${artifactFile}.sha256`, 'manifest.json'];

function assertArtifact(artifact) {
  const {version, manifest, checksum, bytes, source, digest} = artifact;
  assert.equal(manifest.name, '@lyra/voice');
  assert.equal(manifest.version, version);
  assert.equal(manifest.provider, 'codefield');
  assert.equal(manifest.contract, VOICE_PROVIDER_SCHEMA, 'manifest contract must match the Codefield host schema');
  assert.equal(manifest.entry, artifactFile);
  assert.equal(manifest.format, 'esm');
  assert.equal(manifest.privateImports, false);
  assert.equal(manifest.externalImports.length, 1);
  assert.match(
    manifest.externalImports[0],
    /^https:\/\/cdn\.jsdelivr\.net\/npm\/@huggingface\/transformers@\d+\.\d+\.\d+$/,
  );
  assert.deepEqual(manifest.exports.slice().sort(), [
    'CODEFIELD_PROVIDER_ID',
    'CODEFIELD_PROVIDER_PRIORITY',
    'createCodefieldProvider',
    'registerCodefieldProvider',
  ]);
  assert.equal(manifest.sha256, digest);
  assert.equal(manifest.bytes, bytes.length);
  assert.match(checksum, new RegExp(`^${digest}\\s+lyra-codefield\\.js\\s*$`));
  assert.ok(source.startsWith(`/*! @lyra/voice ${version} | Codefield recognition provider | MIT */`));

  // No private imports means no static import or re-export at all. Dynamic
  // imports are allowed only for the public runtime declared in the manifest.
  assert.doesNotMatch(source, /\bfrom\s+["']/, 'the artifact must not use a static import or re-export');
  assert.doesNotMatch(source, /\bimport\s+["']/, 'the artifact must not use a side-effect import');
  assert.doesNotMatch(source, /\bimport\s*\(\s*["'`]\.{1,2}\//, 'the artifact must not load a relative module');
  assert.doesNotMatch(source, /\brequire\s*\(/, 'the artifact must not use CommonJS');
  assert.ok(!source.includes('sourceMappingURL'));
  assert.ok(!source.includes('node_modules'));

  const runtimeVersion = manifest.externalImports[0].split('@').at(-1);
  assert.ok(source.includes('https://cdn.jsdelivr.net/npm/@huggingface/transformers@'), 'the artifact must use the declared CDN');
  assert.ok(source.includes(`"${runtimeVersion}"`), 'manifest runtime version must match the bundle');
  for (const forbidden of ['voice-commands', 'workspace-editor', 'dispatchCommand', 'commandPlan']) {
    assert.ok(!source.includes(forbidden), `browser artifact must not contain ${forbidden}`);
  }
}

test('Codefield vendors only complete, checksummed Lyra artifacts', async () => {
  assert.equal(existsSync(join(projectRoot, 'packages/voice-sdk')), false, 'Codefield must not vendor the Lyra source tree');

  const rootEntries = await readdir(lyraRoot, {withFileTypes: true});
  assert.ok(rootEntries.length > 0, 'app/lyra must contain a provider version');
  assert.ok(rootEntries.every(entry => entry.isDirectory()), 'app/lyra may not contain loose source files');

  for (const entry of rootEntries.sort((a, b) => a.name.localeCompare(b.name))) {
    assert.match(entry.name, /^\d+\.\d+\.\d+$/, `unexpected Lyra artifact folder: ${entry.name}`);
    const entries = await readdir(join(lyraRoot, entry.name), {withFileTypes: true});
    assert.deepEqual(entries.map(item => item.name).sort(), allowlistedFiles);
    assert.ok(entries.every(item => item.isFile()), 'provider artifacts must not contain source folders');
    assertArtifact(await readArtifact(entry.name));
  }

  assert.doesNotMatch(active.loader, /jsdelivr|unpkg|latest/i, 'the loader must not float to a remote or unversioned source');
});

test('Codefield contains no second provider copy or direct Lyra import', async () => {
  for (const root of [appRoot, join(projectRoot, 'src')]) {
    const files = (await readdir(root, {recursive: true})).filter(path => {
      const normalized = path.replaceAll('\\', '/');
      if (!/\.(?:[cm]?js|tsx?)$/.test(normalized)) return false;
      if (normalized.startsWith('lyra/')) return false;
      if (normalized === 'lyra-canary.js') return false;
      if (normalized.startsWith('route-') || normalized.startsWith('vendor/prism/')) return false;
      return true;
    });
    for (const path of files) {
      const fullPath = join(root, path);
      if ((await stat(fullPath)).size > 2_000_000) continue;
      const source = await readFile(fullPath, 'utf8');
      assert.doesNotMatch(
        source,
        /createCodefieldProvider|CODEFIELD_PROVIDER_ID|CODEFIELD_PROVIDER_PRIORITY|registerCodefieldProvider/,
        `${fullPath} looks like a second Lyra provider copy`,
      );
      assert.doesNotMatch(
        source,
        /@lyra\/voice|lyra-codefield|dist\/codefield/i,
        `${fullPath} must not import the Lyra package or bundle directly`,
      );
    }
  }
});

test('the active bundle exposes only the recognition provider surface', async () => {
  const previous = globalThis.window;
  let provider = null;
  globalThis.window = {
    CodefieldVoice: {
      schema: active.manifest.contract,
      registerProvider(value) {
        provider = value;
      },
    },
  };
  let module;
  try {
    module = await import(`${active.bundleUrl.href}?contract=${Date.now()}`);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }

  assert.ok(provider, 'the bundle must register through CodefieldVoice');
  assert.deepEqual(Object.keys(module).sort(), active.manifest.exports.slice().sort());
  assert.deepEqual(Object.keys(provider).sort(), [
    'createRecognizer',
    'id',
    'label',
    'priority',
    'privacy',
    'schema',
    'transport',
    'version',
  ]);
  assert.equal(provider.schema, active.manifest.contract);
  assert.equal(provider.version, active.manifest.version);
  assert.equal(provider.id, 'lyra');
  assert.equal(provider.label, 'Lyra');
  assert.equal(provider.transport, 'local');
  assert.ok(Number.isInteger(provider.priority));
  assert.match(provider.privacy, /never uploaded/i);
  assert.equal(typeof provider.createRecognizer, 'function');
});

test('the active bundle registers through the page boot queue', async () => {
  const queue = {
    _pending: [],
    registerProvider(provider) {
      this._pending.push(provider);
    },
  };
  const previous = globalThis.window;
  globalThis.window = {CodefieldVoice: queue};
  try {
    await import(`${active.bundleUrl.href}?queue=${Date.now()}`);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
  }

  assert.equal(queue._pending.length, 1, 'the bundle must queue its provider');
  assert.equal(queue._pending[0].id, 'lyra');
  assert.equal(queue._pending[0].schema, VOICE_PROVIDER_SCHEMA);

  const registry = createVoiceProviderRegistry();
  const scope = {CodefieldVoice: queue};
  const bridge = installVoiceProviderBridge(registry, scope);
  assert.equal(bridge, queue, 'the bridge replaces the queue with the live API');
  assert.equal(queue._pending, undefined, 'the bridge drains the queue');
  assert.equal(registry.get('lyra')?.id, 'lyra');
  assert.equal(registry.get('lyra')?.transport, 'local');
});

test('Codefield command and editor code stay independent of Lyra', async () => {
  for (const path of [
    'src/voice-commands.js',
    'src/voice-compose.js',
    'src/voice-core.js',
    'app/workspace-editor.js',
    'app/voice.js',
  ]) {
    const source = await readFile(join(projectRoot, path), 'utf8');
    assert.doesNotMatch(
      source,
      /@lyra|lyra-canary|app\/lyra|lyra-codefield|CodefieldVoice/i,
      `${path} must not import or load Lyra`,
    );
  }
});

test('the public status cannot default to Lyra before a real microphone test', async () => {
  const status = await readJson(statusPath);

  assert.ok(['canary', 'default'].includes(status.stage), 'status.stage must be canary or default');
  assert.ok(['unreleased', 'released'].includes(status.releaseState), 'status.releaseState must be unreleased or released');
  assert.equal(status.providerVersion, active.manifest.version);
  assert.equal(status.contract, active.manifest.contract);
  assert.ok(Array.isArray(status.realDeviceMatrix), 'realDeviceMatrix must be an array');
  if (status.realMicrophoneTested) {
    assert.ok(status.realDeviceMatrix.length > 0, 'a real microphone claim needs a recorded device');
    for (const device of status.realDeviceMatrix) {
      for (const key of ['browser', 'os', 'microphone', 'result']) {
        assert.ok(
          typeof device?.[key] === 'string' && device[key].trim(),
          `recorded device is missing ${key}`,
        );
      }
    }
  } else {
    assert.deepEqual(status.realDeviceMatrix, [], 'a real microphone claim needs an empty matrix');
    assert.equal(status.releaseState, 'unreleased', 'the canary cannot be released before a real microphone test');
  }

  if (status.stage === 'default') {
    assert.equal(status.defaultProvider, 'lyra');
    assert.equal(status.realMicrophoneTested, true, 'Lyra cannot be the default before a real microphone test');
    assert.equal(status.releaseState, 'released', 'Lyra cannot be the default while the canary is unreleased');
  } else {
    assert.equal(status.defaultProvider, 'browser');
  }

  const [readme, handoff, plan] = await Promise.all([
    readFile(join(projectRoot, 'README.md'), 'utf8'),
    readFile(join(projectRoot, 'docs/lyra-integration-handoff.md'), 'utf8'),
    readFile(join(projectRoot, 'docs/lyra-real-device-test-plan.md'), 'utf8'),
  ]);
  assert.match(readme, /canary/i);
  assert.match(readme, /fallback/i);
  assert.match(handoff, /real[- ]microphone/i);
  assert.match(handoff, /fallback/i);
  if (status.releaseState === 'unreleased') {
    assert.match(readme, /unreleased/i);
    assert.match(plan, /unreleased/i);
  }
  for (const scenario of ['Permission', 'Model download', 'Stop and restart', 'Blocked bundle', 'Saved-choice reset']) {
    assert.match(plan, new RegExp(`^## \\d+\\. ${scenario}$`, 'm'), `real-device plan is missing ${scenario}`);
  }
});
