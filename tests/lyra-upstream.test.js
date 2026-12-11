import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {activeArtifact} from './lyra-fixture.js';

const upstreamRoot = process.env.LYRA_SDK_ROOT;

function sdkRoot(root) {
  for (const candidate of [root, join(root, 'packages/voice-sdk')]) {
    const packagePath = join(candidate, 'package.json');
    if (!existsSync(packagePath)) continue;
    const packageJson = JSON.parse(readFileSync(packagePath, 'utf8'));
    if (packageJson.name === '@lyra/voice') return candidate;
  }
  throw new Error(`LYRA_SDK_ROOT does not contain @lyra/voice: ${root}`);
}

test(
  'the vendored provider matches the upstream build',
  {skip: !upstreamRoot && 'Set LYRA_SDK_ROOT to the Lyra repository'},
  async () => {
    const local = await activeArtifact();
    const sdk = sdkRoot(resolve(upstreamRoot));
    const upstreamPackage = JSON.parse(await readFile(join(sdk, 'package.json'), 'utf8'));
    const upstreamManifest = JSON.parse(
      await readFile(join(sdk, 'dist/codefield/manifest.json'), 'utf8'),
    );
    const upstreamBundle = await readFile(join(sdk, 'dist/codefield/lyra-codefield.js'));
    const upstreamHash = createHash('sha256').update(upstreamBundle).digest('hex');

    assert.equal(upstreamPackage.name, '@lyra/voice');
    assert.equal(upstreamManifest.version, upstreamPackage.version, 'the upstream build is stale');
    assert.equal(local.version, upstreamPackage.version, 'the active copy is not the upstream package version');
    assert.equal(local.digest, upstreamHash, 'the installed bundle is stale; run the Lyra build and copy it');
    assert.deepEqual(
      local.manifest,
      upstreamManifest,
      'the vendored manifest does not match the upstream build',
    );
  },
);
