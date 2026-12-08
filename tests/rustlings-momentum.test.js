import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  DAILY_GOAL,
  MOMENTUM_BADGES,
  badgeProgress,
  calibrationNote,
  canLogFailure,
  claimDailyGoal,
  ensureMomentum,
  firstErrorTriage,
  freshMomentum,
  momentumLine,
  momentumSignature,
  nextBadge,
  nextRepAction,
  recordMiss,
  recordRepair,
  recordScout,
  repairCandidates,
  todayKey
} from '../app/rustlings-momentum.js';

const dayOne = new Date(2026, 0, 15, 12, 0, 0);
const dayTwo = new Date(2026, 0, 16, 12, 0, 0);

test('a fresh momentum state has a finite daily goal and no badges', () => {
  const state = freshMomentum(dayOne);
  assert.equal(state.today, todayKey(dayOne));
  assert.equal(state.dailyGoal, DAILY_GOAL);
  assert.equal(state.dailyReps, 0);
  assert.equal(state.totalReps, 0);
  assert.equal(state.badges.length, 0);
});

test('a clean repair earns the first-clean badge and keeps the daily count honest', () => {
  const state = freshMomentum(dayOne);
  const result = recordRepair(state, {clean: true}, dayOne);
  assert.equal(result.momentum.dailyReps, 1);
  assert.equal(result.momentum.totalReps, 1);
  assert.equal(result.momentum.clean, 1);
  assert.equal(result.momentum.streak, 1);
  assert.deepEqual(result.unlocked.map(badge => badge.id), ['first-clean']);
  assert.ok(result.momentum.badges.includes('first-clean'));
});

test('recovery and calibration are tracked separately from clean solves', () => {
  const result = recordRepair(freshMomentum(dayOne), {recovery: true, calibrated: true}, dayOne);
  assert.equal(result.momentum.recoveries, 1);
  assert.equal(result.momentum.calibrated, 1);
  assert.equal(result.momentum.clean, 0);
  assert.deepEqual(result.unlocked.map(badge => badge.id), ['phoenix']);
});

test('a failed check breaks only the current streak, never earned reps or badges', () => {
  let state = recordRepair(freshMomentum(dayOne), {clean: true}, dayOne).momentum;
  state = recordRepair(state, {}, dayOne).momentum;
  assert.equal(state.streak, 2);
  const afterMiss = recordMiss(state, dayOne);
  assert.equal(afterMiss.streak, 0);
  assert.equal(afterMiss.dailyReps, 2);
  assert.equal(afterMiss.totalReps, 2);
  assert.ok(afterMiss.badges.includes('first-clean'));
});

test('a new day resets the loop but preserves totals and badges', () => {
  let state = freshMomentum(dayOne);
  for (let index = 0; index < 3; index += 1) state = recordRepair(state, {clean: index === 0}, dayOne).momentum;
  assert.equal(state.dailyReps, 3);
  assert.ok(state.badges.includes('daily-3'));
  const next = ensureMomentum(state, dayTwo);
  assert.equal(next.today, todayKey(dayTwo));
  assert.equal(next.dailyReps, 0);
  assert.equal(next.dailyAwarded, false);
  assert.equal(next.totalReps, 3);
  assert.ok(next.badges.includes('daily-3'), 'earned badges are kept');
  assert.equal(next.dailyGoal, DAILY_GOAL);
});

test('the daily completion claim is paid once and only after the goal', () => {
  let state = freshMomentum(dayOne);
  assert.equal(claimDailyGoal(state, dayOne).earned, false);
  for (let index = 0; index < 3; index += 1) state = recordRepair(state, {}, dayOne).momentum;
  const first = claimDailyGoal(state, dayOne);
  assert.equal(first.earned, true);
  assert.equal(first.momentum.dailyAwarded, true);
  const second = claimDailyGoal(first.momentum, dayOne);
  assert.equal(second.earned, false, 'a replay cannot pay the daily bonus twice');
  assert.equal(second.momentum.dailyAwarded, true);
});

test('scouting three repairs unlocks the repair detective badge', () => {
  let state = freshMomentum(dayOne);
  for (let index = 1; index <= 3; index += 1) {
    const result = recordScout(state, dayOne);
    state = result.momentum;
    if (index === 3) assert.deepEqual(result.unlocked.map(badge => badge.id), ['detective']);
  }
  assert.equal(state.scouts, 3);
});

test('boss clears and long runs unlock their badges', () => {
  let state = freshMomentum(dayOne);
  for (let index = 0; index < 5; index += 1) state = recordRepair(state, {}, dayOne).momentum;
  assert.ok(state.badges.includes('streak-5'));
  const boss = recordRepair(state, {boss: true}, dayOne);
  assert.ok(boss.momentum.badges.includes('boss'));
  assert.equal(boss.momentum.bossClears, 1);
  assert.equal(boss.momentum.totalReps, 6);
});

test('the next badge is an unearned badge, and momentum copy names the stopping point', () => {
  const state = freshMomentum(dayOne);
  assert.equal(nextBadge(state).id, MOMENTUM_BADGES[0].id);
  assert.match(momentumLine(state), /three|3/i);
  const finished = recordRepair(recordRepair(recordRepair(state, {}, dayOne).momentum, {}, dayOne).momentum, {}, dayOne).momentum;
  assert.match(momentumLine(finished), /stop/i);
  assert.equal(nextBadge({...state, badges: MOMENTUM_BADGES.map(badge => badge.id)}), null);
});

test('repair scouting points at the first real starter line, not a removed TODO comment', () => {
  const repair = repairCandidates(
    '// TODO: add the missing keyword.\nx = 5;\nprintln!("x = {x}");',
    'let x = 5;\nprintln!("x = {x}");'
  );
  assert.equal(repair.answer, 1);
  assert.equal(repair.options.find(option => option.index === repair.answer).line.trim(), 'x = 5;');
  assert.ok(repair.options.length >= 2, 'there is at least one real decoy');
  assert.ok(repair.options.every(option => typeof option.line === 'string'));
});

test('repair scouting handles inserted code and identical source defensively', () => {
  const inserted = repairCandidates('fn main() {\n\n}', 'fn main() {\n    let x = 1;\n}');
  assert.equal(inserted.answer, 2, 'insert before the closing brace, not at the blank line');
  assert.ok(inserted.options.some(option => option.index === 2));
  assert.equal(repairCandidates('same();', 'same();'), null);
  assert.equal(repairCandidates('', ''), null);
});

test('repair scouting ignores the ported harness and comments when locating the starter line', () => {
  const starter = 'fn __cf_original_main() {\n    // TODO: initialize\n    let x: i32;\n    println!("Number {x}");\n}\nfn main() { __cf_original_main(); }';
  const solution = '#![allow(clippy::needless_late_init)]\nfn __cf_original_main() {\n    // fixed\n    let x: i32 = 42;\n    println!("Number {x}");\n}\nfn main() { __cf_original_main(); }';
  const repair = repairCandidates(starter, solution);
  assert.equal(repair.answer, 2);
  assert.equal(repair.options.find(option => option.index === repair.answer).line.trim(), 'let x: i32;');
  assert.ok(!/__cf|__CODEFIELD/.test(repair.options.find(option => option.index === repair.answer).line));
});

test('first-error triage reads the real compiler code and the output-only case', () => {
  const type = firstErrorTriage({ok: false, error: 'error[E0308]: mismatched types\n  --> main.rs:4:9'});
  assert.equal(type.code, 'E0308');
  assert.equal(type.id, 'type');
  assert.match(type.line, /mismatched types/);

  const ownership = firstErrorTriage({ok: false, error: 'error[E0382]: borrow of moved value: `x`'});
  assert.equal(ownership.id, 'ownership');

  const rawCompilerText = firstErrorTriage({
    ok: false,
    error: 'Compilation failed.',
    stderr: 'error[E0308]: mismatched types\n  --> main.rs:4:9'
  });
  assert.equal(rawCompilerText.code, 'E0308');
  assert.equal(rawCompilerText.id, 'type');

  const logic = firstErrorTriage({ok: true, output: '11\n'}, true);
  assert.equal(logic.id, 'logic');
  assert.equal(logic.code, '');

  const unknown = firstErrorTriage({ok: false, error: 'error: something unexpected'});
  assert.equal(unknown.id, 'other');

  const testFailure = firstErrorTriage({ok: false, error: "thread 'main' panicked at assertion failed"});
  assert.equal(testFailure.id, 'logic');
});

test('the next badge shows a concrete, bounded progress step', () => {
  const state = {...freshMomentum(dayOne), scouts: 2, dailyReps: 2};
  const detective = MOMENTUM_BADGES.find(badge => badge.id === 'detective');
  const daily = MOMENTUM_BADGES.find(badge => badge.id === 'daily-3');
  assert.deepEqual(badgeProgress(state, detective), {current: 2, target: 3, text: '2/3'});
  assert.deepEqual(badgeProgress(state, daily), {current: 2, target: 3, text: '2/3'});
  assert.deepEqual(badgeProgress({...state, dailyReps: 99}, daily), {current: 3, target: 3, text: '3/3'});
  assert.equal(badgeProgress(state, {id: 'unknown'}), null);
});

test('failed checks are logged only where momentum can change', () => {
  assert.equal(canLogFailure({repairLab: true, passed: false}), true);
  assert.equal(canLogFailure({repairLab: true, passed: true}), false);
  assert.equal(canLogFailure({repairLab: true, passed: true, bossMode: true}), true);
  assert.equal(canLogFailure({repairLab: false, passed: false}), false);
  assert.equal(canLogFailure(), false);
});

test('next-rep copy changes only at the daily stopping point', () => {
  assert.deepEqual(nextRepAction({dailyReps: 2, dailyGoal: 3}), {label: 'Next rep →', title: 'Go to the next repair'});
  assert.deepEqual(nextRepAction({dailyReps: 3, dailyGoal: 3}), {label: 'Practice another →', title: 'Optional practice; today’s loop is already complete.'});
  assert.equal(nextRepAction().label, 'Next rep →');
});

test('the panel signature ignores attempt-only changes but notices momentum changes', () => {
  const state = {...freshMomentum(dayOne), streak: 2, dailyReps: 1};
  assert.equal(momentumSignature(state), momentumSignature({...state}));
  assert.notEqual(momentumSignature(state), momentumSignature({...state, streak: 0}));
  assert.notEqual(momentumSignature(state), momentumSignature({...state, dailyReps: 2}));
});

test('calibration notes turn both outcome directions into useful feedback', () => {
  assert.match(calibrationNote({clean: true, confidence: 'certain'}), /called it/i);
  assert.match(calibrationNote({clean: true, confidence: 'guess'}), /better than you thought/i);
  assert.match(calibrationNote({clean: false, confidence: 'certain'}), /needed a retry/i);
  assert.equal(calibrationNote({clean: true, confidence: 'likely'}), '');
});

test('a repaired save file cannot create an unreasonable daily goal', () => {
  assert.equal(ensureMomentum({dailyGoal: 999}, dayOne).dailyGoal, 20);
  assert.equal(ensureMomentum({dailyGoal: 0}, dayOne).dailyGoal, DAILY_GOAL);
});
