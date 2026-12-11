import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
  MOTION_TRAILS,
  advanceMotionState,
  defaultMotionState,
  isTrailComplete,
  matchesStepRoute,
  matchingStepIndices,
  motionPrimaryLabel,
  normalizeMotionState,
  routeFacts,
  syncStepIndex,
  trailById
} from '../app/motion-mode-model.js';

test('every Motion trail has a real next route and a finite close', () => {
  for (const trail of MOTION_TRAILS) {
    assert.ok(trail.steps.length >= 4, `${trail.id} should have at least four stops`);
    assert.equal(trail.steps.at(-1).id, 'close');
    for (const step of trail.steps.slice(0, -1)) {
      assert.ok(step.href, `${trail.id}/${step.id} needs a route`);
    }
    assert.equal(trail.steps.at(-1).href !== undefined, true);
  }
});

test('route facts normalize a Learn lesson and a practice problem', () => {
  const learn = routeFacts('/app/learn.html?lesson=values-types&language=javascript');
  assert.equal(learn.path, 'learn.html');
  assert.equal(learn.params.lesson, 'values-types');
  const practice = routeFacts('/app/problems-v2.html?p=two-sum&language=javascript&mode=problem');
  assert.equal(practice.path, 'problems-v2.html');
  assert.equal(practice.params.p, 'two-sum');
});

test('Learn read and try steps both match, with read as the first landing', () => {
  const trail = trailById('foundations');
  const facts = routeFacts('/app/learn.html?lesson=values-types&language=javascript');
  assert.deepEqual(matchingStepIndices(trail, facts), [1, 2]);
  assert.equal(matchesStepRoute(trail.steps[1], facts), true);
  assert.equal(matchesStepRoute(trail.steps[3], facts), false);
});

test('practice matching respects the selected language', () => {
  const rust = routeFacts('/app/problems-v2.html?p=two-sum&language=rust&mode=problem');
  const javascript = routeFacts('/app/problems-v2.html?p=two-sum&language=javascript&mode=problem');
  assert.equal(matchingStepIndices(trailById('rust'), javascript).includes(2), false);
  assert.equal(matchingStepIndices(trailById('foundations'), javascript).includes(3), true);
  assert.equal(matchingStepIndices(trailById('rust'), rust).includes(2), true);
});

test('sync keeps a chosen step on the same page and adopts a matching route', () => {
  const trail = trailById('foundations');
  const facts = routeFacts('/app/learn.html?lesson=values-types&language=javascript');
  const picked = normalizeMotionState({active: true, trailId: 'foundations', stepIndex: 2});
  assert.equal(syncStepIndex(picked, trail, facts).stepIndex, 2);
  const lost = normalizeMotionState({active: true, trailId: 'foundations', stepIndex: 0});
  assert.equal(syncStepIndex(lost, trail, facts).stepIndex, 1);
});

test('an off-trail page does not erase the held step', () => {
  const trail = trailById('foundations');
  const facts = routeFacts('/app/projects.html');
  const state = normalizeMotionState({active: true, trailId: 'foundations', stepIndex: 2, done: ['map', 'read']});
  assert.deepEqual(syncStepIndex(state, trail, facts), state);
});

test('returning to an earlier route does not drag a later step backward', () => {
  const trail = trailById('foundations');
  const facts = routeFacts('/app/learn.html?lesson=values-types&language=javascript');
  const state = normalizeMotionState({active: true, trailId: 'foundations', stepIndex: 3, done: ['map', 'read', 'try']});
  assert.equal(syncStepIndex(state, trail, facts).stepIndex, 3);
});

test('advance marks the visited step and moves one stop at a time', () => {
  const trail = trailById('rust');
  const state = normalizeMotionState({active: true, trailId: 'rust', stepIndex: 0});
  const next = advanceMotionState(state, trail, 1);
  assert.equal(next.stepIndex, 1);
  assert.deepEqual(next.done, ['read']);
  assert.equal(isTrailComplete(next, trail), false);
});

test('the final advance completes the trail without an extra step', () => {
  const trail = trailById('foundations');
  let state = normalizeMotionState({
    active: true,
    trailId: 'foundations',
    stepIndex: trail.steps.length - 1,
    done: trail.steps.slice(0, -1).map(step => step.id)
  });
  state = advanceMotionState(state, trail, 1);
  assert.equal(state.stepIndex, trail.steps.length - 1);
  assert.equal(isTrailComplete(state, trail), true);
  assert.equal(advanceMotionState(state, trail, 1).stepIndex, trail.steps.length - 1);
});

test('finishing the final stop completes a contextual start that skipped orientation', () => {
  const trail = trailById('foundations');
  const last = trail.steps[trail.steps.length - 1];
  const state = normalizeMotionState({
    active: true,
    trailId: 'foundations',
    stepIndex: trail.steps.length - 1,
    done: ['read', 'try', 'practice', last.id]
  });
  assert.equal(isTrailComplete(state, trail), true);
  assert.equal(state.done.includes('map'), false);
});

test('back never moves before the first stop and preserves visited steps', () => {
  const trail = trailById('foundations');
  const state = normalizeMotionState({active: true, stepIndex: 1, done: ['map']});
  const back = advanceMotionState(state, trail, -1);
  assert.equal(back.stepIndex, 0);
  assert.deepEqual(back.done, ['map']);
  assert.equal(advanceMotionState(back, trail, -1).stepIndex, 0);
});

test('one primary action changes from doing the stop to moving on', () => {
  const trail = trailById('foundations');
  const read = trail.steps[1];
  assert.equal(motionPrimaryLabel({step: read, isFinal: false, onPage: true, offTrail: false, started: false, visited: false}), 'Find the reading');
  assert.equal(motionPrimaryLabel({step: read, isFinal: false, onPage: true, offTrail: false, started: false, visited: true}), 'Next stop →');
  assert.equal(motionPrimaryLabel({step: read, isFinal: false, onPage: false, offTrail: true, started: true, visited: false}), 'Continue to read the values lesson');
  assert.equal(motionPrimaryLabel({step: read, isFinal: false, onPage: false, offTrail: false, started: false, visited: false}), 'Open the lesson');
  assert.equal(motionPrimaryLabel({step: trail.steps.at(-1), isFinal: true, onPage: true, offTrail: false, started: true, visited: false}), 'Finish trail');
  assert.equal(motionPrimaryLabel({step: null, isFinal: false, onPage: false, offTrail: false, started: false, visited: false}), 'Next stop →');
});

test('normalization rejects unavailable trails, bad steps, duplicate done ids and pins', () => {
  const state = normalizeMotionState({
    active: true,
    trailId: 'missing',
    stepIndex: 999,
    done: ['map', 'map', 'unknown'],
    collapsed: true,
    trailPinned: true
  });
  assert.equal(state.trailId, 'foundations');
  assert.equal(state.stepIndex, trailById('foundations').steps.length - 1);
  assert.deepEqual(state.done, ['map']);
  assert.equal(state.collapsed, true);
  assert.equal(state.trailPinned, true);
  assert.deepEqual(normalizeMotionState(null), defaultMotionState());
});
