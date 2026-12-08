import test from 'node:test';
import assert from 'node:assert/strict';
import {pathDepth} from '../app/path-depth.js';
import {paths as corePaths} from '../app/learning-paths-data.js';
import {extraPaths} from '../app/learning-paths-extra.js';

const allPaths = [...corePaths, ...extraPaths];

// Content-pack paths carry their stage goals in the generated path index, so
// their outcomes have one authored source instead of a second manual copy.
test('every static learning path has one outcome per stage and a written capstone', () => {
  assert.deepEqual(
    Object.keys(pathDepth).sort(),
    allPaths.map(path => path.id).sort(),
    'path-depth ids should match the path catalog'
  );

  for (const path of allPaths) {
    const depth = pathDepth[path.id];
    assert.ok(depth, `${path.id} should have depth content`);
    assert.equal(depth.outcomes.length, path.stages.length, `${path.id} needs one outcome per stage`);
    assert.equal(new Set(depth.outcomes).size, depth.outcomes.length, `${path.id} outcomes should be distinct`);
    for (const outcome of depth.outcomes) {
      assert.equal(typeof outcome, 'string');
      assert.ok(outcome.length >= 40, `${path.id} outcome should be specific`);
    }
    assert.equal(typeof depth.capstone, 'string');
    assert.ok(depth.capstone.length >= 60, `${path.id} capstone should describe a real artifact`);
  }
});
