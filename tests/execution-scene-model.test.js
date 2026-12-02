import test from 'node:test';
import assert from 'node:assert/strict';
import {
  arrayCells,
  buildSceneModel,
  codeWindow,
  sceneSummary,
  sceneValue,
  sceneVariables
} from '../app/execution-scene-model.js';

test('arrayCells reads flat arrays without evaluating source', () => {
  assert.deepEqual(arrayCells('[1, 2, 3]'), ['1', '2', '3']);
  assert.deepEqual(arrayCells('["a,b", \'c\']'), ['a,b', 'c']);
  assert.deepEqual(arrayCells('[]'), []);
  assert.equal(arrayCells('[[1, 2], [3]]'), null);
  assert.equal(arrayCells('not an array'), null);
});

test('sceneValue recognises the visual primitives used by the canvas', () => {
  const array = sceneValue({name: 'nums', type: 'Array', display: '[2, 7, 11]'});
  assert.equal(array.kind, 'array');
  assert.deepEqual(array.cells, ['2', '7', '11']);

  const number = sceneValue({name: 'total', type: 'Integer', display: '42'});
  assert.equal(number.kind, 'number');
  assert.equal(number.number, 42);
  assert.ok(number.magnitude > 0 && number.magnitude <= 1);

  const string = sceneValue({name: 'word', type: 'String', display: '"hello"'});
  assert.equal(string.kind, 'string');
  assert.deepEqual(string.characters, ['h', 'e', 'l', 'l', 'o']);

  const object = sceneValue({name: 'seen', type: 'Map', display: 'Map (2)'});
  assert.equal(object.kind, 'collection');
});

test('sceneVariables marks changes and keeps one-step missing bindings', () => {
  const previous = {variables: [
    {name: 'nums', type: 'Array', display: '[1, 2]'},
    {name: 'i', type: 'Integer', display: '0'},
    {name: 'gone', type: 'String', display: '"old"'}
  ]};
  const step = {
    variables: [
      {name: 'nums', type: 'Array', display: '[1, 2, 3]'},
      {name: 'i', type: 'Integer', display: '1'}
    ]
  };
  const values = sceneVariables(step, previous);
  const byName = new Map(values.map(value => [value.name, value]));
  assert.equal(byName.get('nums').changed, true);
  assert.equal(byName.get('i').changed, true);
  assert.equal(byName.get('gone').missing, true);
});

test('codeWindow keeps a bounded active window at both ends', () => {
  const source = Array.from({length: 20}, (_, index) => 'line ' + (index + 1)).join('\n');
  const first = codeWindow(source, 1, 3);
  assert.equal(first.from, 1);
  assert.equal(first.to, 4);
  assert.equal(first.lines[0].active, true);
  const last = codeWindow(source, 20, 3);
  assert.equal(last.from, 17);
  assert.equal(last.to, 20);
  assert.equal(last.lines.at(-1).active, true);
});

test('buildSceneModel builds an idle scene without a trace', () => {
  const model = buildSceneModel({source: 'print("hi")'});
  assert.equal(model.empty, true);
  assert.equal(model.total, 0);
  assert.equal(model.code.lines[0].text, 'print("hi")');
  assert.match(sceneSummary(model), /No execution yet/);
});

test('buildSceneModel carries variables, changes, visits, and trail', () => {
  const steps = [
    {line: 1, event: 'start', variables: []},
    {line: 2, event: 'assignment', variables: [{name: 'x', type: 'Integer', display: '1'}]},
    {line: 2, event: 'assignment', variables: [{name: 'x', type: 'Integer', display: '2'}], changes: [{path: 'x'}]},
    {line: 3, event: 'return', variables: [{name: 'x', type: 'Integer', display: '2'}], result: '2'}
  ];
  const model = buildSceneModel({source: 'a\nb\nc', steps, index: 2});
  assert.equal(model.empty, false);
  assert.equal(model.index, 2);
  assert.equal(model.eventLabel, 'Assignment');
  assert.equal(model.activeLine, 2);
  assert.equal(model.variables[0].changed, true);
  assert.equal(model.changed, 1);
  assert.equal(model.code.lines.find(line => line.number === 2).visits, 2);
  assert.equal(model.trail.at(-1).active, true);
  assert.equal(model.stats.steps, 4);
  assert.match(sceneSummary(model), /Step 3 of 4, assignment on line 2/);

  const final = buildSceneModel({source: 'a\nb\nc', steps, index: 3});
  assert.equal(final.result, '2');
  assert.equal(final.eventLabel, 'Return');
});

test('buildSceneModel clamps an out-of-range index', () => {
  const steps = [{line: 1, event: 'line', variables: []}, {line: 2, event: 'line', variables: []}];
  assert.equal(buildSceneModel({steps, index: 99}).index, 1);
  assert.equal(buildSceneModel({steps, index: -5}).index, 0);
});
