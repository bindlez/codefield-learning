import test from 'node:test';
import assert from 'node:assert/strict';
import {
  bridgeHeadline,
  clearStudioBridge,
  countBridgeBlocks,
  readStudioBridge,
  saveStudioBridge,
  STUDIO_BRIDGE_KEY
} from '../app/studio-bridge.js';

function memoryStorage() {
  const items = new Map();
  return {
    getItem: key => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: key => items.delete(key)
  };
}

const tree = [
  {
    group: 'Program',
    name: 'Function',
    pattern: 'function {1}({2}) {\n  {3}\n}',
    inputs: ['name', 'parameters', 'body'],
    slots: [
      'total',
      'nums',
      [
        {group: 'Program', name: 'Print', pattern: 'console.log({1});', inputs: ['value'], slots: ['total']},
        {group: 'Program', name: 'Return', pattern: 'return {1};', inputs: ['value'], slots: ['0']}
      ]
    ]
  }
];

test('the bridge stores a readable record', () => {
  const storage = memoryStorage();
  const saved = saveStudioBridge({origin: 'blocks', language: 'ruby', code: 'puts 1', nodes: tree}, storage);
  assert.equal(saved.origin, 'blocks');
  assert.match(saved.savedAt, /^\d{4}-\d{2}-\d{2}T/);
  assert.ok(storage.getItem(STUDIO_BRIDGE_KEY).includes('"language":"ruby"'));
  const read = readStudioBridge(storage);
  assert.equal(read.origin, 'blocks');
  assert.equal(read.language, 'ruby');
  assert.equal(read.code, 'puts 1');
  assert.equal(read.nodes.length, 1);
});

test('the bridge refuses a record without code or a known origin', () => {
  const storage = memoryStorage();
  assert.throws(() => saveStudioBridge({origin: 'blocks', code: '   '}, storage), /needs code/);
  assert.throws(() => saveStudioBridge({origin: 'elsewhere', code: 'x'}, storage), /known origin/);
  assert.equal(readStudioBridge(storage), null);
});

test('the bridge reads nothing from broken storage', () => {
  const storage = memoryStorage();
  storage.setItem(STUDIO_BRIDGE_KEY, '{not json');
  assert.equal(readStudioBridge(storage), null);
  storage.setItem(STUDIO_BRIDGE_KEY, JSON.stringify({origin: 'blocks', code: ''}));
  assert.equal(readStudioBridge(storage), null);
});

test('the bridge counts nested blocks, including step lists', () => {
  assert.equal(countBridgeBlocks(tree), 3);
  assert.equal(bridgeHeadline({origin: 'blocks', language: 'ruby', nodes: tree}), 'Visual Studio · ruby · 3 blocks');
  assert.equal(bridgeHeadline({origin: 'blocks', language: 'ruby', nodes: tree, name: 'Sum'}), 'Visual Studio · ruby · 3 blocks · Sum');
  assert.equal(bridgeHeadline({origin: 'algorithm', language: 'python', nodes: []}), 'Algorithm Studio · python');
  assert.equal(countBridgeBlocks(null), 0);
});

test('clearing removes the handoff', () => {
  const storage = memoryStorage();
  saveStudioBridge({origin: 'algorithm', language: 'python', code: 'return 1'}, storage);
  clearStudioBridge(storage);
  assert.equal(readStudioBridge(storage), null);
});
