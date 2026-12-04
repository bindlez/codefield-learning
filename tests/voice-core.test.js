import test from 'node:test';
import assert from 'node:assert/strict';
import { needsVoiceConfirmation, confirmVoiceCommand, transcriptFrom } from '../src/voice-core.js';

test('voice asks before replacing, deleting or writing long text', () => {
  assert.equal(needsVoiceConfirmation('insert', 'puts 1'), false);
  assert.equal(needsVoiceConfirmation('insert', 'a\nb'), true);
  assert.equal(needsVoiceConfirmation('insert', 'x'.repeat(241)), true);
  assert.equal(needsVoiceConfirmation('insert', 'x'.repeat(240)), false);
  assert.equal(needsVoiceConfirmation('replace', 'small'), true);
  assert.equal(needsVoiceConfirmation('delete', ''), true);
});

test('confirming a spoken edit applies it once through the editor', () => {
  const calls = [];
  const editor = { insert: text => calls.push(text) };
  assert.deepEqual(confirmVoiceCommand('insert', editor, 'puts 1'), { ok: true, inserted: 'puts 1' });
  assert.equal(calls.length, 1);
  assert.equal(confirmVoiceCommand('insert', editor, '').ok, false);
  assert.equal(calls.length, 1);
  assert.match(confirmVoiceCommand('insert', null, 'x').error, /Open an editor/);
});

test('confirming survives an editor that throws', () => {
  const editor = { insert: () => { throw new Error('read-only'); } };
  assert.deepEqual(confirmVoiceCommand('insert', editor, 'x'), { ok: false, error: 'read-only' });
});

test('transcript reads the newest recognizer alternative', () => {
  assert.equal(transcriptFrom([{ results: [[{ transcript: ' run code ' }]] }]), 'run code');
  assert.equal(transcriptFrom([{ transcript: 'undo' }]), 'undo');
  assert.equal(transcriptFrom([]), '');
  assert.equal(transcriptFrom([{ results: [[{ transcript: 'a' }]] }, { results: [[{ transcript: 'b' }]] }]), 'b');
});
