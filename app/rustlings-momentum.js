// The engagement layer for Rustlings Rebuilt and the official port.
// The rules are intentionally earned, not random: prediction, calibration,
// recovery, a visible daily stopping point, and optional no-hint replays.

import {displayErrorText} from '../src/official-error.js';

export const MOMENTUM_VERSION = 1;
export const DAILY_GOAL = 3;

export const MOMENTUM_BADGES = [
  { id: 'first-clean', label: 'Clean start', icon: '✦', detail: 'Pass a lab first try without opening a hint.', progress: {field: 'clean', target: 1} },
  { id: 'detective', label: 'Repair detective', icon: '⌕', detail: 'Spot the first repair in three labs.', progress: {field: 'scouts', target: 3} },
  { id: 'phoenix', label: 'Phoenix', icon: '↺', detail: 'Recover after a failed check.', progress: {field: 'recoveries', target: 1} },
  { id: 'calibrated', label: 'Calibrated', icon: '◎', detail: 'Call three clean passes with confidence.', progress: {field: 'calibrated', target: 3} },
  { id: 'streak-5', label: 'Hot compiler', icon: '⌁', detail: 'Build a five-repair streak.', progress: {field: 'bestStreak', target: 5} },
  { id: 'daily-3', label: 'Daily loop', icon: '◈', detail: 'Finish a day’s repair goal.', progress: {field: 'dailyReps', target: 'dailyGoal'} },
  { id: 'boss', label: 'No-hint boss', icon: '♛', detail: 'Clear a lab rematch with hints hidden.', progress: {field: 'bossClears', target: 1} },
  { id: 'ten-reps', label: 'Ten strong', icon: '✶', detail: 'Complete ten Rustlings repairs.', progress: {field: 'totalReps', target: 10} }
];

export function todayKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const number = value => Math.max(0, Number(value) || 0);

export function freshMomentum(date = new Date()) {
  return {
    version: MOMENTUM_VERSION,
    today: todayKey(date),
    dailyReps: 0,
    dailyGoal: DAILY_GOAL,
    dailyAwarded: false,
    totalReps: 0,
    streak: 0,
    bestStreak: 0,
    clean: 0,
    recoveries: 0,
    scouts: 0,
    calibrated: 0,
    bossClears: 0,
    badges: [],
    lastPassAt: ''
  };
}

// Keep the day counter honest across midnight, but never erase earned totals or
// badges. A new day starts at zero reps; a streak is a record, not a debt.
export function ensureMomentum(raw, date = new Date()) {
  const base = freshMomentum(date);
  const state = { ...base, ...(raw && typeof raw === 'object' ? raw : {}) };
  state.version = MOMENTUM_VERSION;
  state.dailyGoal = Math.min(20, Math.max(1, Math.floor(number(state.dailyGoal) || DAILY_GOAL)));
  state.badges = Array.isArray(state.badges) ? [...new Set(state.badges.filter(id => MOMENTUM_BADGES.some(badge => badge.id === id)))] : [];
  for (const key of ['dailyReps', 'totalReps', 'streak', 'bestStreak', 'clean', 'recoveries', 'scouts', 'calibrated', 'bossClears']) {
    state[key] = Math.floor(number(state[key]));
  }
  if (state.today !== base.today) {
    state.today = base.today;
    state.dailyReps = 0;
    state.dailyAwarded = false;
  }
  return state;
}

function unlock(state) {
  const unlocked = [];
  for (const badge of MOMENTUM_BADGES) {
    const target = targetFor(badge, state);
    if (!state.badges.includes(badge.id) && number(state[badge.progress.field]) >= target) {
      state.badges.push(badge.id);
      unlocked.push(badge);
    }
  }
  return unlocked;
}

export function recordRepair(raw, { clean = false, recovery = false, calibrated = false, boss = false } = {}, date = new Date()) {
  const state = ensureMomentum(raw, date);
  state.totalReps += 1;
  state.dailyReps += 1;
  state.streak += 1;
  state.bestStreak = Math.max(state.bestStreak, state.streak);
  state.lastPassAt = date.toISOString();
  if (clean) state.clean += 1;
  if (recovery) state.recoveries += 1;
  if (calibrated) state.calibrated += 1;
  if (boss) state.bossClears += 1;
  return { momentum: state, unlocked: unlock(state) };
}

export function recordScout(raw, date = new Date()) {
  const state = ensureMomentum(raw, date);
  state.scouts += 1;
  return { momentum: state, unlocked: unlock(state) };
}

export function claimDailyGoal(raw, date = new Date()) {
  const state = ensureMomentum(raw, date);
  if (state.dailyReps >= state.dailyGoal && !state.dailyAwarded) {
    state.dailyAwarded = true;
    return { momentum: state, earned: true };
  }
  return { momentum: state, earned: false };
}

// A failed check breaks the current streak, but never removes earned reps,
// badges, or daily progress. Keeping those separate is what makes a retry feel
// like recovery instead of a punishment.
export function recordMiss(raw, date = new Date()) {
  const state = ensureMomentum(raw, date);
  state.streak = 0;
  return state;
}

export const TRIAGE_CATEGORIES = [
  {id: 'missing', label: 'A missing name or import', codes: ['E0425', 'E0432', 'E0433', 'E0412', 'E0405', 'E0531']},
  {id: 'type', label: 'A type or trait mismatch', codes: ['E0308', 'E0277', 'E0599', 'E0061', 'E0107', 'E0369', 'E0605', 'E0638']},
  {id: 'ownership', label: 'A borrow, move or mutability problem', codes: ['E0382', 'E0499', 'E0502', 'E0503', 'E0505', 'E0515', 'E0596', 'E0716']},
  {id: 'syntax', label: 'A syntax, pattern or toolchain error', codes: ['E0001', 'E0004', 'E0005', 'E0463', 'E0658']},
  {id: 'logic', label: 'The program runs, but the answer is wrong'}
];

export function firstErrorTriage(result, ranButWrong = false) {
  if (ranButWrong) return {line: 'The program runs, but its output is not the target yet.', code: '', id: 'logic'};
  const text = `${displayErrorText(result)}\n${result.output || ''}`.replace(/\r/g, '');
  const lines = text.split('\n').map(line => line.trim()).filter(Boolean);
  const errorLine = lines.find(line => /^error(\[E\d{4}\])?:/.test(line)) || lines[0] || 'The program did not compile.';
  const code = (errorLine.match(/\bE\d{4}\b/) || [])[0] || '';
  const testFailure = !code && /panicked|assertion|test failed/i.test(text);
  return {
    line: errorLine.slice(0, 220),
    code,
    id: testFailure ? 'logic' : (TRIAGE_CATEGORIES.find(entry => entry.codes?.includes(code))?.id || 'other')
  };
}

export function nextBadge(state) {
  return MOMENTUM_BADGES.find(badge => !state.badges.includes(badge.id)) || null;
}

// Show a concrete next step instead of a vague locked badge. Progress is
// clamped so a repaired save file can never produce an impossible-looking bar.
function targetFor(badge, state) {
  return badge.progress.target === 'dailyGoal' ? state.dailyGoal : badge.progress.target;
}

export function badgeProgress(state, badge) {
  const recipe = badge?.progress;
  if (!recipe) return null;
  const target = targetFor(badge, state);
  const current = Math.min(number(state[recipe.field]), target);
  return {current, target, text: `${current}/${target}`};
}

// Attempts are only logged for repair labs, and a cleared lab is read-only for
// momentum unless the learner deliberately re-enters the no-hint boss rematch.
export function canLogFailure({repairLab = false, passed = false, bossMode = false} = {}) {
  return Boolean(repairLab && (!passed || bossMode));
}

export function nextRepAction(state = {}) {
  const done = number(state.dailyReps) >= (number(state.dailyGoal) || DAILY_GOAL);
  return done
    ? {label: 'Practice another →', title: 'Optional practice; today’s loop is already complete.'}
    : {label: 'Next rep →', title: 'Go to the next repair'};
}

// A compact identity for the panel. It lets the UI skip a full rebuild when a
// repeated failure changes attempts but not any momentum number.
export function momentumSignature(state = {}) {
  return [state.today, state.dailyReps, state.dailyGoal, state.streak, state.bestStreak, state.clean, state.recoveries, state.scouts, state.calibrated, state.bossClears, ...(state.badges || [])].join('|');
}

// Calibration is the point of the confidence call: being certain and clean is
// good, but being certain and wrong (or unsure and clean) is the useful lesson.
export function calibrationNote({clean = false, confidence = ''} = {}) {
  if (clean && confidence === 'certain') return 'Calibration: you called it and cleared it first try.';
  if (clean && confidence === 'guess') return 'You called it a guess; the read was better than you thought.';
  if (!clean && confidence === 'certain') return 'You called it certain and needed a retry; that is useful calibration evidence.';
  return '';
}

export function momentumLine(state) {
  if (state.dailyReps >= state.dailyGoal) {
    return 'Daily loop complete. The useful move now is to stop while it still feels good.';
  }
  if (!state.dailyReps) return `One repair starts today’s loop. ${state.dailyGoal} is the whole goal.`;
  const left = state.dailyGoal - state.dailyReps;
  return `${left} more ${left === 1 ? 'repair finishes' : 'repairs finish'} today’s loop. No endless mode required.`;
}

// The first line whose trimmed shape differs is the smallest repair the starter
// needs. The wrong options are nearby real lines, so the choice tests reading
// rather than guessing from line numbers.
export function repairCandidates(starter, solution, max = 4) {
  const split = text => String(text ?? '').replace(/\r\n?/g, '\n').split('\n');
  const before = split(starter);
  const after = split(solution);
  const substantive = line => {
    const text = line.trim();
    return Boolean(text) && !text.startsWith('//') && !text.startsWith('/*') && !text.startsWith('*');
  };
  const hasPortHarness = before.some(line => line.includes('__cf_original_main'));
  const isHarness = line => {
    const text = line.trim();
    return text.includes('__CODEFIELD')
      || text.includes('__cf_original_main')
      || text.startsWith('#![')
      || (hasPortHarness && /^fn main\(\).*\{$/.test(text));
  };
  // Compare the code that matters, not the port's harness or removed TODO
  // comments. Keep original line numbers so the prediction still points at the
  // editor the learner is reading.
  const meaningful = lines => lines
    .map((line, index) => ({line, index}))
    .filter(entry => substantive(entry.line) && !isHarness(entry.line));
  const beforeCode = meaningful(before);
  const afterCode = meaningful(after);
  if (!beforeCode.length) return null;
  const shortest = Math.min(beforeCode.length, afterCode.length);
  let answer = -1;
  for (let index = 0; index < shortest; index += 1) {
    if (beforeCode[index].line.trimEnd() !== afterCode[index].line.trimEnd()) {
      answer = beforeCode[index].index;
      break;
    }
  }
  if (answer < 0 && beforeCode.length !== afterCode.length) {
    answer = beforeCode[shortest]?.index ?? beforeCode[beforeCode.length - 1].index;
  }
  if (answer < 0) return null;
  const picked = new Set([answer]);
  const offsets = [1, -1, 2, -2, 3, -3, 4, 5, -4, 6, -5];
  const answerPosition = beforeCode.findIndex(entry => entry.index === answer);
  for (const offset of offsets) {
    if (picked.size >= max) break;
    const entry = beforeCode[answerPosition + offset];
    if (!entry || picked.has(entry.index)) continue;
    picked.add(entry.index);
  }
  let cursor = 0;
  while (picked.size < Math.min(max, beforeCode.length) && cursor < beforeCode.length) {
    if (!picked.has(beforeCode[cursor].index)) picked.add(beforeCode[cursor].index);
    cursor += 1;
  }
  if (picked.size < 2) return null;
  return {
    answer,
    options: [...picked].sort((a, b) => a - b).map(index => ({ index, line: before[index] }))
  };
}
