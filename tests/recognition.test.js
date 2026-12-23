import test from 'node:test';
import assert from 'node:assert/strict';
import {createRecognitionAdapter, recognitionSupport} from '../src/recognition.js';

function fakeRecognition() {
  const created = [];
  class Fake {
    constructor() {
      this.startCalls = 0;
      this.stopCalls = 0;
      this.abortCalls = 0;
      this.continuous = false;
      this.interimResults = false;
      created.push(this);
    }
    start() { this.startCalls++; }
    stop() { this.stopCalls++; }
    abort() { this.abortCalls++; }
  }
  return {Fake, created};
}
const result = (transcript, isFinal = false) => ({isFinal, 0: {transcript}});

test('capability info reports support and whether recognition uses the network', () => {
  const missing = recognitionSupport({});
  assert.equal(missing.supported, false);
  assert.equal(missing.engine, 'none');
  assert.equal(missing.usesNetwork, false);
  assert.match(missing.disclosure, /unavailable/i);

  const available = recognitionSupport({webkitSpeechRecognition: function () {}});
  assert.equal(available.supported, true);
  assert.equal(available.engine, 'browser');
  assert.equal(available.usesNetwork, true);
  assert.match(available.disclosure, /speech service|network/i);

  const events = [];
  const unsupported = createRecognitionAdapter({onEvent: event => events.push(event)});
  assert.equal(unsupported.info.supported, false);
  assert.equal(unsupported.start(), false);
  assert.equal(events.at(-1).type, 'error');
  assert.equal(events.at(-1).code, 'unsupported');
  assert.equal(events.at(-1).fatal, true);
  assert.equal(unsupported.getState().status, 'unsupported');

  const {Fake} = fakeRecognition();
  const local = createRecognitionAdapter({Recognition: Fake, usesNetwork: false});
  assert.equal(local.info.supported, true);
  assert.equal(local.usesNetwork, false);
  assert.match(local.info.disclosure, /locally/i);
});

test('interim results are exposed once and finals fire exactly once', () => {
  const events = [];
  const {Fake, created} = fakeRecognition();
  const adapter = createRecognitionAdapter({Recognition: Fake, onEvent: event => events.push(event)});
  assert.equal(adapter.start(), true);
  assert.equal(adapter.start(), false);
  const recognition = created[0];
  assert.equal(recognition.startCalls, 1);
  assert.equal(recognition.continuous, true);
  assert.equal(recognition.interimResults, true);

  recognition.onresult({resultIndex: 0, results: [result('highlight')]});
  recognition.onresult({resultIndex: 0, results: [result('highlight')]});
  assert.deepEqual(events.filter(event => event.type === 'partial').map(event => event.text), ['highlight']);
  assert.equal(events.filter(event => event.type === 'final').length, 0);
  assert.equal(adapter.getState().partial, 'highlight');

  recognition.onresult({resultIndex: 0, results: [result('highlight tally')]});
  assert.deepEqual(events.filter(event => event.type === 'partial').map(event => event.text), ['highlight', 'highlight tally']);

  recognition.onresult({resultIndex: 0, results: [result('highlight tally', true)]});
  recognition.onresult({resultIndex: 0, results: [result('highlight tally', true)]});
  assert.deepEqual(events.filter(event => event.type === 'final').map(event => event.text), ['highlight tally']);
  assert.equal(adapter.getState().partial, '');

  recognition.onresult({resultIndex: 1, results: [result('highlight tally', true), result('run code', true)]});
  assert.deepEqual(events.filter(event => event.type === 'final').map(event => event.text), ['highlight tally', 'run code']);
});

test('an unexpected end exposes an interruption and restarts unless stopped', () => {
  const events = [];
  const {Fake, created} = fakeRecognition();
  const adapter = createRecognitionAdapter({Recognition: Fake, onEvent: event => events.push(event)});
  adapter.start();
  const recognition = created[0];
  recognition.onend();
  assert.deepEqual(events.filter(event => ['interruption', 'restart'].includes(event.type)).map(event => event.type), ['interruption', 'restart']);
  assert.equal(events.find(event => event.type === 'interruption').reason, 'ended');
  assert.equal(recognition.startCalls, 2);
  assert.equal(adapter.getState().status, 'listening');
  assert.equal(adapter.getState().listening, true);

  adapter.stop();
  recognition.onend();
  assert.equal(recognition.startCalls, 2);
  assert.equal(events.filter(event => event.type === 'restart').length, 1);
  assert.equal(adapter.getState().status, 'idle');
  assert.equal(adapter.getState().listening, false);

  const manual = [];
  const second = fakeRecognition();
  const noRestart = createRecognitionAdapter({Recognition: second.Fake, restartOnEnd: false, onEvent: event => manual.push(event)});
  noRestart.start();
  second.created[0].onend();
  assert.equal(second.created[0].startCalls, 1);
  assert.deepEqual(manual.filter(event => ['interruption', 'restart'].includes(event.type)).map(event => event.type), ['interruption']);
  assert.equal(noRestart.getState().status, 'idle');
});

test('fatal errors explain the problem and do not restart; network errors recover', () => {
  const events = [];
  const {Fake, created} = fakeRecognition();
  const adapter = createRecognitionAdapter({Recognition: Fake, onEvent: event => events.push(event)});
  adapter.start();
  const recognition = created[0];
  recognition.onerror({error: 'not-allowed'});
  recognition.onend();
  const denied = events.find(event => event.type === 'error');
  assert.equal(denied.code, 'not-allowed');
  assert.equal(denied.fatal, true);
  assert.match(denied.message, /permission/i);
  assert.match(denied.message, /microphone/i);
  assert.equal(events.some(event => event.type === 'restart'), false);
  assert.equal(adapter.getState().status, 'error');
  assert.equal(adapter.getState().listening, false);
  assert.equal(recognition.startCalls, 1);

  assert.equal(adapter.start(), true);
  assert.equal(recognition.startCalls, 2);
  assert.equal(adapter.getState().error, null);

  const retryEvents = [];
  const second = fakeRecognition();
  const recovering = createRecognitionAdapter({Recognition: second.Fake, onEvent: event => retryEvents.push(event)});
  recovering.start();
  const retry = second.created[0];
  retry.onerror({error: 'network'});
  const network = retryEvents.find(event => event.type === 'error');
  assert.equal(network.fatal, false);
  assert.match(network.message, /network/i);
  retry.onend();
  assert.deepEqual(retryEvents.filter(event => ['interruption', 'restart'].includes(event.type)).map(event => event.type), ['interruption', 'restart']);
  assert.equal(retry.startCalls, 2);
  assert.equal(recovering.getState().status, 'listening');
});

test('destroy aborts recognition and removes handlers', () => {
  const {Fake, created} = fakeRecognition();
  const adapter = createRecognitionAdapter({Recognition: Fake});
  adapter.start();
  const recognition = created[0];
  adapter.destroy();
  assert.equal(recognition.abortCalls, 1);
  assert.equal(recognition.onresult, null);
  assert.equal(recognition.onerror, null);
  assert.equal(recognition.onend, null);
  assert.equal(recognition.onstart, null);
  assert.equal(adapter.getState().status, 'idle');
  assert.equal(adapter.getState().listening, false);
  adapter.destroy();
});
