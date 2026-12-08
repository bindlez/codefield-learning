import test from 'node:test';
import assert from 'node:assert/strict';
import { isLearningTrack, nextTrackAfter, pathExit } from '../app/learn-navigation.js';

const tracks = [
  { id: 'ruby', title: 'The Ruby path', language: 'ruby', lessonIds: ['ruby-hello', 'ruby-end'] },
  { id: 'ruby-mastery', title: 'Ruby Mastery', language: 'ruby', lessonIds: ['rm-01', 'rm-30'] },
  { id: 'empty', title: 'Empty path', language: 'ruby', lessonIds: [] },
  { id: 'go', title: 'The Go path', language: 'go', lessonIds: ['go-first'] },
  { id: 'learning', title: 'Learning to Learn', language: 'learning', lessonIds: ['ltl-01', 'ltl-10'] }
];
const finalTrack = { id: 'forge', title: 'The Forge Line', language: 'javascript', lessonIds: ['forge-1', 'forge-5'] };

test('a path end finds the next path that actually has lessons', () => {
  assert.equal(nextTrackAfter(tracks, 'ruby')?.id, 'ruby-mastery');
  assert.equal(nextTrackAfter(tracks, 'go')?.id, 'learning');
  assert.equal(nextTrackAfter(tracks, 'missing'), null);
});

test('pathExit distinguishes the next path from the Learning Lab finish', () => {
  assert.equal(isLearningTrack(tracks[4]), true);
  assert.equal(isLearningTrack(tracks[0]), false);
  assert.deepEqual(pathExit(tracks, tracks[0]), {
    type: 'track',
    track: tracks[1],
    lessonId: 'rm-01'
  });
  assert.deepEqual(pathExit(tracks, tracks[4]), { type: 'lab' });
  assert.deepEqual(pathExit([...tracks, finalTrack], tracks[4]), { type: 'lab' });
  assert.deepEqual(pathExit([...tracks.slice(0, 4), finalTrack], finalTrack), { type: 'complete' });
  assert.equal(pathExit(tracks, { id: 'missing', language: 'ruby' }), null);
});