import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_STUDY_STEPS,
  STORAGE_KEY,
  STUDY_MOVES,
  addStudyStep,
  createStudyBoard,
  defaultMoveIds,
  firstPendingStep,
  loadStudyBoard,
  movePromptFor,
  moveStudyStep,
  normalizeStudyBoard,
  removeStudyStep,
  saveStudyBoard,
  studyBoardKey,
  studyBoardSummary,
  studyMoveById,
  studyScript,
  toggleStudyStep,
  updateStudyStep
} from '../app/learning-board-model.js';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key),
    data
  };
}

const lessonContext = {
  surface: 'lesson',
  kind: 'Lesson',
  title: 'Read code like a computer',
  track: 'Start here',
  language: 'JavaScript',
  objective: 'Trace a short program with a table of names and values.',
  actionHref: '#checkpoint-editor'
};

test('move library is stable, typed, and has distinct accents', () => {
  assert.equal(new Set(STUDY_MOVES.map(move => move.id)).size, STUDY_MOVES.length);
  assert.equal(STUDY_MOVES.length, 6);
  for (const move of STUDY_MOVES) {
    assert.match(move.id, /^[a-z]+$/);
    assert.ok(move.name && move.glyph && move.accent);
    assert.ok(move.defaultMinutes >= 1);
    assert.deepEqual(Object.keys(move.prompts).sort(), ['deep', 'light', 'steady']);
  }
  assert.equal(studyMoveById('trace').name, 'Trace');
  assert.equal(studyMoveById('nope'), null);
});

test('lesson and path rituals begin with the right formula', () => {
  const lesson = createStudyBoard({key: 'lesson:welcome:javascript', surface: 'lesson', title: 'Welcome'});
  assert.deepEqual(lesson.steps.map(step => step.moveId), defaultMoveIds('lesson'));
  assert.equal(lesson.steps.length, 5);
  assert.equal(studyBoardSummary(lesson).minutes, 26);
  const path = createStudyBoard({key: 'path:hashing', surface: 'path', title: 'Hash maps and sets'});
  assert.deepEqual(path.steps.map(step => step.moveId), defaultMoveIds('path'));
  assert.ok(path.steps.some(step => step.moveId === 'stress'));
  assert.equal(studyBoardKey({surface: 'tutorial', id: 'ruby-hello', language: 'ruby'}), 'tutorial:ruby-hello:ruby');
});

test('steps add, reorder, tune, complete and remove like board components', () => {
  const board = createStudyBoard({key: 'lesson:arrays:javascript', surface: 'lesson', title: 'Arrays'});
  const added = addStudyStep(board, 'stress', 1);
  assert.equal(added.moveId, 'stress');
  assert.equal(board.steps[1].id, added.id);
  assert.equal(board.steps.length, 6);
  assert.equal(moveStudyStep(board, added.id, 0), true);
  assert.equal(board.steps[0].id, added.id);
  assert.equal(moveStudyStep(board, 'missing', 2), false);
  assert.equal(updateStudyStep(board, added.id, 'minutes', 99), true);
  assert.equal(board.steps[0].minutes, 30);
  assert.equal(updateStudyStep(board, added.id, 'minutes', -4), true);
  assert.equal(board.steps[0].minutes, 1);
  assert.equal(updateStudyStep(board, added.id, 'effort', 'impossible'), false);
  assert.equal(updateStudyStep(board, added.id, 'focus', '  watch   the boundary  '), true);
  assert.equal(board.steps[0].focus, 'watch the boundary');
  assert.equal(toggleStudyStep(board, added.id), true);
  assert.equal(studyBoardSummary(board).done, 1);
  assert.equal(removeStudyStep(board, added.id), true);
  assert.equal(board.steps.some(step => step.id === added.id), false);
  assert.equal(firstPendingStep(board).done, false);
});

test('generated script follows the context and marks completed moves', () => {
  const board = createStudyBoard({key: 'lesson:recursion:javascript', surface: 'lesson', title: 'Recursion'});
  updateStudyStep(board, board.steps[1].id, 'effort', 'deep');
  updateStudyStep(board, board.steps[1].id, 'focus', 'follow the call stack');
  const script = studyScript(board, {
    ...lessonContext,
    title: 'Recursion',
    stage: 'Recursive traversal'
  });
  assert.equal(script.steps.length, 5);
  assert.match(script.steps[1].prompt, /Trace two examples/);
  assert.match(script.steps[1].prompt, /Focus: follow the call stack/);
  assert.match(script.scriptText, /STUDY RITUAL/);
  assert.match(script.scriptText, /\[ \] 02 · Trace/);
  toggleStudyStep(board, board.steps[1].id);
  const updated = studyScript(board, {...lessonContext, title: 'Recursion'});
  assert.match(updated.scriptText, /\[x\] 02 · Trace/);
  assert.equal(updated.summary.done, 1);
  assert.equal(studyScript(createStudyBoard({key: 'empty', surface: 'path', title: 'Empty'}), {surface: 'path', title: 'Path'}).summary.count, 5);
});

test('path prompts name the stage and keep board limits intact', () => {
  const board = createStudyBoard({key: 'path:arrays', surface: 'path', title: 'Arrays and sequences'});
  const context = {
    surface: 'path',
    kind: 'Skill path',
    title: 'Arrays and sequences',
    stage: 'Index and scan',
    language: 'JavaScript'
  };
  const trace = board.steps.find(step => step.moveId === 'trace');
  assert.match(movePromptFor(trace, context), /Index and scan/);
  const build = board.steps.find(step => step.moveId === 'build');
  updateStudyStep(board, build.id, 'effort', 'deep');
  assert.match(movePromptFor(build, context), /JavaScript/);
  for (let index = 0; index < MAX_STUDY_STEPS + 3; index += 1) addStudyStep(board, 'predict');
  assert.equal(board.steps.length, MAX_STUDY_STEPS);
  assert.equal(addStudyStep(board, 'orient'), null);
});

test('normalization rejects broken data and storage round-trips the board', () => {
  const broken = normalizeStudyBoard({
    surface: 'nonsense',
    steps: [
      {id: 'same', moveId: 'trace', minutes: 500, effort: 'impossible'},
      {id: 'same', moveId: 'predict', done: true},
      {id: 'bad', moveId: 'not-a-move'},
      null
    ]
  });
  assert.equal(broken.surface, 'lesson');
  assert.equal(broken.steps.length, 2);
  assert.notEqual(broken.steps[0].id, broken.steps[1].id);
  assert.equal(broken.steps[0].minutes, 30);
  assert.equal(broken.steps[0].effort, 'steady');

  const storage = memoryStorage();
  const board = createStudyBoard({key: 'lesson:strings:javascript', surface: 'lesson', title: 'Strings'});
  board.steps[0].done = true;
  assert.equal(saveStudyBoard(storage, board), true);
  const raw = JSON.parse(storage.getItem(STORAGE_KEY));
  assert.ok(raw['lesson:strings:javascript']);
  const loaded = loadStudyBoard(storage, 'lesson:strings:javascript');
  assert.equal(loaded.title, 'Strings');
  assert.equal(loaded.steps.length, 5);
  assert.equal(loaded.steps[0].done, true);
  assert.equal(loadStudyBoard(storage, 'lesson:not-there:javascript'), null);
  assert.equal(loadStudyBoard(null, board.key), null);
});
