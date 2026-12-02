import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAtlasModel,
  atlasBlocks,
  atlasPointPath,
  atlasStepSummary,
  eventTone
} from '../app/trace-atlas-model.js';

const source = `function solve(nums) {
  let total = 0;
  for (const n of nums) {
    if (n > 0) {
      total += n;
    }
  }
  return total;
}`;

test('atlas lanes keep execution order and repeated line visits', () => {
  const steps = [
    { event: 'start', line: null, story: 'Started solve.' },
    { event: 'assignment', line: 2, story: 'total = 0', snapshot: { vars: [{ name: 'total', type: 'Integer', display: '0' }] } },
    { event: 'assignment', line: 5, story: 'total = 1', changes: [{ path: 'total', before: { display: '0' }, after: { display: '1' } }] },
    { event: 'assignment', line: 5, story: 'total = 3', changes: [{ path: 'total', before: { display: '1' }, after: { display: '3' } }] },
    { event: 'return', line: 8, story: 'returned 3', result: { type: 'Integer', display: '3' } },
    { event: 'end', line: null, story: 'Recording ended.' }
  ];
  const model = buildAtlasModel({ source, steps });
  assert.equal(model.points.length, 6);
  assert.deepEqual(model.points.map(point => point.line), [1, 2, 5, 5, 8, 8]);
  assert.equal(new Set(model.points.map(point => point.x)).size, 6);
  assert.equal(model.points[2].y, model.points[3].y);
  assert.equal(model.points[2].changed, true);
  assert.equal(model.stats.steps, 6);
  assert.equal(model.stats.lines, 4);
  assert.equal(model.stats.changes, 2);
  assert.ok(model.width > 600);
});

test('atlas regions nest from indentation without inventing a call tree', () => {
  const blocks = atlasBlocks(source.split('\n'));
  assert.equal(blocks.length, 3);
  assert.deepEqual(blocks.map(block => block.kind), ['scope', 'loop', 'branch']);
  assert.deepEqual(blocks.map(block => block.depth), [0, 1, 2]);
  assert.match(blocks[0].label, /function solve/);
  assert.match(blocks[1].label, /for/);
  assert.match(blocks[2].label, /if/);
  assert.ok(blocks[0].yStart < blocks[1].yStart);
  assert.ok(blocks[1].yEnd <= blocks[0].yEnd);
  assert.ok(blocks[2].yEnd <= blocks[1].yEnd);
});

test('atlas marks loop regions with their visit count', () => {
  const steps = Array.from({ length: 6 }, (_, index) => ({ event: 'assignment', line: index % 2 ? 4 : 5 }));
  const model = buildAtlasModel({ source, steps });
  const loop = model.blocks.find(block => block.kind === 'loop');
  assert.ok(loop);
  assert.equal(loop.visits, 6);
  assert.equal(model.stats.loopPasses, 6);
});

test('atlas paths are deterministic and curved through every beat', () => {
  const model = buildAtlasModel({
    source,
    steps: [
      { event: 'start', line: 1 },
      { event: 'assignment', line: 2 },
      { event: 'assignment', line: 5 }
    ]
  });
  const path = atlasPointPath(model.points);
  assert.match(path, /^M /);
  assert.equal((path.match(/ C /g) || []).length, 2);
  assert.equal(atlasPointPath([]), '');
});

test('atlas summaries and event tones are stable for focus and labels', () => {
  assert.equal(eventTone('condition'), 'gold');
  assert.equal(eventTone('exception'), 'coral');
  assert.equal(eventTone('assignment'), 'mint');
  assert.equal(eventTone('not-real'), 'slate');
  assert.equal(atlasStepSummary({ event: 'assignment', changes: [{ path: 'x', before: { display: '1' }, after: { display: '2' } }] }), 'x  1 → 2');
  assert.equal(atlasStepSummary({ event: 'exception', error: { type: 'ValueError' } }), 'ValueError');
  assert.equal(atlasStepSummary({ event: 'return', result: { display: '3' } }), 'result 3');
});

test('empty traces still produce an honest empty scene', () => {
  const model = buildAtlasModel({ source: '', steps: [] });
  assert.equal(model.points.length, 0);
  assert.equal(model.lines.length, 1);
  assert.equal(model.stats.steps, 0);
  assert.equal(model.stats.lines, 0);
  assert.ok(model.width >= 620);
});
