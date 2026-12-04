import test from 'node:test';
import assert from 'node:assert/strict';

import {
  chooseVoiceProvider,
  createBrowserVoiceProvider,
  createVoiceProviderRegistry,
  installVoiceProviderBridge,
  normalizeRecognitionError,
  normalizeSpeechResults,
  normalizeVoiceProvider
} from '../src/voice-recognition.js';

function result(transcript, isFinal) {
  const value = [{transcript, confidence: 0.9}];
  value.isFinal = isFinal;
  return value;
}

function provider(id, priority = 0) {
  return {
    schema: 1,
    id,
    label: id.toUpperCase(),
    version: '1.0.0',
    transport: 'local',
    priority,
    privacy: 'Audio stays on this device.',
    createRecognizer: () => ({start() {}, stop() {}})
  };
}

test('speech results split interim text from final transcripts in order', () => {
  assert.deepEqual(normalizeSpeechResults({
    resultIndex: 0,
    results: [result('hello', true), result('world', false)]
  }), {partial: 'world', finals: ['hello']});

  assert.deepEqual(normalizeSpeechResults({
    resultIndex: 1,
    results: [result('already handled', true), result('count equals', false)]
  }), {partial: 'count equals', finals: []});

  assert.deepEqual(normalizeSpeechResults({
    resultIndex: 1,
    results: [result('old', true), result('one', true), result('two', true)]
  }), {partial: '', finals: ['one', 'two']});

  assert.deepEqual(normalizeSpeechResults({results: [result('  ', true)]}), {partial: '', finals: []});
  assert.deepEqual(normalizeSpeechResults(null), {partial: '', finals: []});
});

test('recognition errors become readable errors and identify fatal states', () => {
  assert.deepEqual(normalizeRecognitionError({error: 'not-allowed'}), {
    code: 'not-allowed',
    fatal: true,
    message: 'Microphone permission was denied.'
  });
  assert.deepEqual(normalizeRecognitionError({error: 'network', message: 'offline'}), {
    code: 'network',
    fatal: true,
    message: 'offline'
  });
  assert.equal(normalizeRecognitionError({error: 'no-speech'}).fatal, false);
  assert.equal(normalizeRecognitionError({code: 'aborted'}).message, 'Speech recognition stopped.');
  assert.deepEqual(normalizeRecognitionError({code: 'custom', fatal: false}), {
    code: 'custom',
    fatal: false,
    message: 'Speech recognition error: custom.'
  });
});

test('the browser provider configures the engine and forwards normalized events', () => {
  class MockRecognition {
    static instances = [];
    constructor() {
      MockRecognition.instances.push(this);
    }
    start() {
      this.started = true;
      this.onstart?.();
    }
    stop() {
      this.stopped = true;
      this.onend?.();
    }
  }
  const browser = createBrowserVoiceProvider({webkitSpeechRecognition: MockRecognition});
  assert.ok(browser);
  assert.equal(browser.id, 'browser');
  const events = [];
  const recognizer = browser.createRecognizer({
    continuous: true,
    interimResults: true,
    language: 'en-US',
    onstart: () => events.push('start'),
    onpartial: text => events.push(`partial:${text}`),
    onfinal: text => events.push(`final:${text}`),
    onerror: error => events.push(`error:${error.code}:${error.fatal}`),
    onend: () => events.push('end')
  });
  const raw = MockRecognition.instances.at(-1);
  assert.equal(raw.continuous, true);
  assert.equal(raw.interimResults, true);
  assert.equal(raw.lang, 'en-US');

  recognizer.start();
  raw.onresult({resultIndex: 0, results: [result('count', false)]});
  raw.onresult({resultIndex: 0, results: [result('count equals 3', true)]});
  raw.onerror({error: 'audio-capture'});
  recognizer.stop();
  assert.deepEqual(events, [
    'start',
    'partial:count',
    'final:count equals 3',
    'error:audio-capture:true',
    'end'
  ]);
  assert.equal(raw.stopped, true);
});

test('a browser without speech recognition produces no provider', () => {
  assert.equal(createBrowserVoiceProvider({}), null);
});

test('provider ids, labels and factories are validated', () => {
  assert.throws(() => normalizeVoiceProvider(null), /must be an object/);
  assert.throws(() => normalizeVoiceProvider({...provider('Lyra')}), /lowercase/);
  assert.throws(() => normalizeVoiceProvider({...provider('lyra'), label: ''}), /needs a label/);
  assert.throws(() => normalizeVoiceProvider({...provider('lyra'), createRecognizer: null}), /createRecognizer/);
  assert.throws(() => normalizeVoiceProvider({...provider('lyra'), schema: 2}), /schema 2/);
  const normalized = normalizeVoiceProvider({...provider('lyra'), transport: 'satellite', priority: NaN});
  assert.equal(normalized.transport, 'unknown');
  assert.equal(normalized.priority, 0);
  assert.equal(Object.isFrozen(normalized), true);
});

test('auto selection prefers the highest priority while an explicit choice wins', () => {
  const registry = createVoiceProviderRegistry();
  registry.register({...provider('browser'), priority: -100});
  registry.register(provider('lyra', 20));
  registry.register(provider('other', 5));
  assert.equal(chooseVoiceProvider(registry.list()).id, 'lyra');
  assert.equal(chooseVoiceProvider(registry.list(), 'browser').id, 'browser');
  assert.equal(chooseVoiceProvider(registry.list(), 'missing'), null);
  assert.equal(chooseVoiceProvider([], 'auto'), null);
});

test('registry subscribers see replacement and removal without errors', () => {
  const registry = createVoiceProviderRegistry();
  const seen = [];
  const unsubscribe = registry.subscribe(list => seen.push(list.map(item => item.id)));
  const remove = registry.register(provider('lyra', 1));
  registry.register(provider('lyra', 2));
  assert.equal(registry.get('lyra').priority, 2);
  remove();
  assert.equal(registry.get('lyra').priority, 2, 'the stale unregister callback must not remove a replacement');
  registry.unregister('lyra');
  assert.equal(registry.get('lyra'), null);
  unsubscribe();
  assert.deepEqual(seen, [['lyra'], ['lyra'], []]);
});

test('the global bridge drains a pre-load queue and accepts later registration', () => {
  const registry = createVoiceProviderRegistry();
  const scope = {CodefieldVoice: {_pending: [provider('lyra', 10)]}};
  const api = installVoiceProviderBridge(registry, scope);
  assert.equal(scope.CodefieldVoice, api);
  assert.equal(scope.CodefieldVoice._pending, undefined);
  assert.equal(registry.get('lyra').label, 'LYRA');
  assert.deepEqual(scope.CodefieldVoice.listProviders(), [{
    id: 'lyra',
    label: 'LYRA',
    version: '1.0.0',
    transport: 'local',
    priority: 10
  }]);

  scope.CodefieldVoice.registerProvider({...provider('browser'), priority: -100});
  assert.deepEqual(scope.CodefieldVoice.listProviders().map(item => item.id), ['lyra', 'browser']);
  assert.equal(scope.CodefieldVoice.schema, 1);
});

test('an invalid queued provider is ignored without breaking the bridge', () => {
  const warnings = [];
  const originalWarn = console.warn;
  console.warn = message => warnings.push(message);
  try {
    const registry = createVoiceProviderRegistry();
    const scope = {CodefieldVoice: {_pending: [{id: 'bad'}]}};
    assert.doesNotThrow(() => installVoiceProviderBridge(registry, scope));
    assert.deepEqual(registry.list(), []);
    assert.equal(warnings.length, 1);
  } finally {
    console.warn = originalWarn;
  }
});
