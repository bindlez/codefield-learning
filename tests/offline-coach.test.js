import test from 'node:test';
import assert from 'node:assert/strict';
import {OFFLINE_PROVIDER, offlineReply, offlineTaskForLabel} from '../app/offline-coach.js';
import {chatResponse} from '../app/connection.js';

test('the offline provider is clearly a keyless local option', () => {
  assert.equal(OFFLINE_PROVIDER.id, 'offline');
  assert.equal(OFFLINE_PROVIDER.kind, 'offline');
  assert.match(OFFLINE_PROVIDER.label, /free/i);
  assert.match(OFFLINE_PROVIDER.note, /No API key/i);
});

test('the sync fallback still answers common glossary terms', () => {
  for (const [question, heading] of [['What is a tuple?', /### Tuple/], ['What is big O?', /### Big O/], ['What is a pointer?', /### Pointer/]]) {
    const reply = offlineReply({question});
    assert.match(reply, heading);
    assert.doesNotMatch(reply, /I can work without a key/);
  }
});

test('offline explanation reads the visible source without claiming execution', () => {
  const reply = offlineReply({
    task: 'explain',
    question: 'Explain this code',
    context: {
      language: 'javascript',
      code: 'function add(a, b) {\n  return a + b;\n}\nconsole.log(add(1, 2));'
    }
  });
  assert.match(reply, /Offline coach/);
  assert.match(reply, /JavaScript/);
  assert.match(reply, /add/);
  assert.match(reply, /source reading, not an execution trace/);
  assert.doesNotMatch(reply, /I ran/i);
});

test('offline diagnosis uses the structured error line and a next check', () => {
  const code = 'const rows = null;\nconsole.log(rows.length);';
  const reply = offlineReply({
    task: 'diagnose',
    question: 'Why is it failing?',
    context: {
      language: 'javascript',
      code,
      lastRun: {
        result: {
          ok: false,
          error: 'TypeError: Cannot read properties of null (reading \'length\')',
          errorInfo: {runtime: 'javascript', className: 'TypeError', message: 'Cannot read properties of null (reading \'length\')', line: 2, column: 18}
        }
      }
    }
  });
  assert.match(reply, /line 2, column 18/);
  assert.match(reply, /TypeError/);
  assert.match(reply, /next check/i);
  assert.match(reply, /null/);
});

test('offline diagnosis recognizes a failed practice example row', () => {
  const output = JSON.stringify({
    error: '',
    diagnostics: [],
    results: [{passed: false, input: 'add(1, 2)', expected: 3, actual: 4}]
  });
  const reply = offlineReply({
    task: 'diagnose',
    question: 'Why is it failing?',
    context: {language: 'javascript', output}
  });
  assert.match(reply, /expected \*\*3\*\*, got \*\*4\*\*/i);
  assert.match(reply, /add\(1, 2\)/);
  assert.doesNotMatch(reply, /No failing result/i);
  assert.doesNotMatch(reply, /program stopped with an error|jump to the location|tool did not report a source line/i);
});

test('offline review surfaces strict findings without claiming correctness', () => {
  const reply = offlineReply({
    task: 'review',
    context: {
      language: 'rust',
      code: 'fn main() {\n    let value = Some(1).unwrap();\n    println!("{value:?}");\n}'
    }
  });
  assert.match(reply, /CF-S22/);
  assert.match(reply, /unwrap/);
  assert.match(reply, /cannot prove correctness/i);
});

test('offline mode never echoes source when code sharing is off', () => {
  const reply = offlineReply({
    task: 'explain',
    includeCode: false,
    context: {
      language: 'javascript',
      code: 'SECRET_SOURCE_TOKEN',
      output: 'SECRET_OUTPUT_TOKEN',
      lastRun: {result: {error: 'SECRET_ERROR_TOKEN'}},
      details: 'A small task'
    }
  });
  assert.doesNotMatch(reply, /SECRET_SOURCE_TOKEN/);
  assert.doesNotMatch(reply, /SECRET_OUTPUT_TOKEN|SECRET_ERROR_TOKEN/);
  assert.match(reply, /Code sharing is off/);
});

test('offline quick-action labels route to their promised local formats', () => {
  assert.equal(offlineTaskForLabel('Edge cases'), 'edge');
  assert.equal(offlineTaskForLabel('Add tests'), 'tests');
  assert.equal(offlineTaskForLabel('Make it clearer'), 'clarity');
  assert.equal(offlineTaskForLabel('What next?'), 'next');
  assert.equal(offlineTaskForLabel('Syntax lesson'), 'syntax');
  assert.equal(offlineTaskForLabel('Go deeper'), 'deeper');
  assert.equal(offlineTaskForLabel('Find a bug'), 'diagnose');
  assert.equal(offlineTaskForLabel('Recommend a problem'), 'recommend');
  const context = {language: 'javascript', code: 'function add(a, b) {\n  return a + b;\n}'};
  assert.match(offlineReply({task: 'edge', label: 'Edge cases', context}), /Edge cases to try/);
  assert.match(offlineReply({task: 'tests', label: 'Add tests', context}), /Test cases to write/);
  assert.match(offlineReply({task: 'clarity', label: 'Make it clearer', context}), /Readability pass/);
  assert.match(offlineReply({task: 'next', label: 'What next?', context}), /Next move/);
});

test('offline routing does not treat the word knowledge as an edge case', () => {
  const reply = offlineReply({question: 'What is knowledge?', context: {}});
  assert.doesNotMatch(reply, /Edge cases to try/);
});

test('offline chat answers a known concept and otherwise states its limits', () => {
  const closure = offlineReply({question: 'What is a closure?', context: {}});
  assert.match(closure, /keeps access to variables/);
  const vague = offlineReply({question: 'Tell me a story', context: {}});
  assert.match(vague, /can work without a key/i);
  assert.match(vague, /What is a sliding window/i);
});

test('the offline chat response works through the shared connection shape', async () => {
  const response = await chatResponse({
    provider: 'offline',
    ambientTask: 'explain',
    ambientContext: {language: 'python', code: 'def add(a, b):\n    return a + b'},
    messages: [{role: 'user', content: 'Explain this code'}]
  });
  assert.equal(response.ok, true);
  const data = await response.json();
  assert.match(data.text, /Python/);
  assert.match(data.text, /add/);
});
