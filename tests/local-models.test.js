import test from 'node:test';
import assert from 'node:assert/strict';
import {LOCAL_PROVIDERS, probeLocalModels, describeLocal} from '../app/local-models.js';

test('only servers that answer are reported, with their loaded models', async () => {
  const discover = async ({provider}) => {
    if (provider === 'ollama') return {models: ['qwen2.5-coder:7b', 'nomic-embed-text']};
    throw Error('ECONNREFUSED');
  };
  const running = await probeLocalModels(LOCAL_PROVIDERS, provider => provider.baseUrl, discover);
  assert.equal(running.length, 1);
  assert.equal(running[0].provider, 'ollama');
  assert.deepEqual(running[0].models, ['qwen2.5-coder:7b']);
  assert.equal(running[0].running, true);
});

test('a server with no loaded model is reported as running but not as ready', async () => {
  const running = await probeLocalModels([LOCAL_PROVIDERS[2]], () => null, async () => ({models: []}));
  assert.equal(running.length, 1);
  assert.match(describeLocal(running[0]), /running at .*no model is loaded/);
});

test('the probe never throws when every server is down', async () => {
  const running = await probeLocalModels(LOCAL_PROVIDERS, () => null, async () => { throw Error('down'); });
  assert.deepEqual(running, []);
  assert.equal(describeLocal(null), '');
});
