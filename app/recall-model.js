// Recall model and unified memory ledger.
//
// The learning content already contains a retrieval question in almost every
// lesson and tutorial. This module turns those questions into a small,
// local-first memory deck: capture an answer, schedule the card, and let the
// learner rate how the recall felt. It deliberately borrows the simplest
// useful parts of SM-2 rather than an opaque "AI remembers for you" service.
//
// Checkpoints, bug hunts and failed practice cases write to the same state.
// They become "open" cards: the learner retrieves the idea first, then reveals
// the reference and rates the recall like any other card.
//
// No DOM and no browser storage live here. The UI and persistence wrap this.

export const RECALL_VERSION = 2;
export const RECALL_STORAGE_KEY = 'codefield.recall.v2';
export const RECALL_LEGACY_STORAGE_KEY = 'codefield.recall.v1';
export const RECALL_SESSION_LIMIT = 5;
export const RECALL_UPDATED_EVENT = 'codefield:recall-updated';
export const MINUTE_MS = 60 * 1000;
export const MAX_EVIDENCE = 300;

export const RECALL_RATINGS = Object.freeze([
  {id: 'again', label: 'Again', quality: 1, interval: '10m', blurb: 'Bring it back soon'},
  {id: 'hard', label: 'Hard', quality: 3, interval: '1d', blurb: 'I had to work for it'},
  {id: 'good', label: 'Good', quality: 4, interval: '2d', blurb: 'Solid recall'},
  {id: 'easy', label: 'Easy', quality: 5, interval: '4d', blurb: 'Already automatic'}
]);

export const LEDGER_KINDS = Object.freeze(['quiz', 'checkpoint', 'bug', 'problem']);
const OPEN_KINDS = new Set(['checkpoint', 'bug', 'problem']);
const ratingById = new Map(RECALL_RATINGS.map(rating => [rating.id, rating]));
const RESULT_VALUES = new Set(['correct', 'wrong']);
const EVIDENCE_RESULTS = new Set(['pass', 'fail', 'partial']);
const EVIDENCE_KINDS = new Set(['quiz', 'checkpoint', 'bug', 'tests']);

function clamp(value, min, max, fallback = min) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, number));
}

function cleanText(value, limit = 200) {
  return String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, limit);
}

function timestamp(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number) : 0;
}

function integer(value, fallback = 0, min = 0, max = 100000) {
  return Math.round(clamp(value, min, max, fallback));
}

function dateKey(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizeCard(value) {
  const source = value && typeof value === 'object' ? value : {};
  const attempts = integer(source.attempts, 0, 0, 100000);
  const correct = integer(source.correct, 0, 0, attempts);
  const reviewedAt = timestamp(source.reviewedAt);
  const kind = LEDGER_KINDS.includes(source.kind) ? source.kind : 'quiz';
  return {
    kind,
    seen: Boolean(source.seen) || attempts > 0 || reviewedAt > 0,
    attempts,
    correct,
    lastResult: RESULT_VALUES.has(source.lastResult) ? source.lastResult : '',
    lastChoice: source.lastChoice === null || source.lastChoice === undefined
      ? -1
      : integer(source.lastChoice, -1, -1, 100),
    lastSeenAt: timestamp(source.lastSeenAt),
    reviewedAt,
    intervals: integer(source.intervals, 0, 0, 100000),
    intervalMinutes: integer(source.intervalMinutes, 0, 0, 365 * 1440),
    ease: clamp(source.ease, 1.3, 3, 2.5),
    repetitions: integer(source.repetitions, 0, 0, 1000),
    lapses: integer(source.lapses, 0, 0, 100000),
    dueAt: timestamp(source.dueAt),
    lastRating: ratingById.has(source.lastRating) ? source.lastRating : '',
    note: cleanText(source.note, 240),
    prompt: cleanText(source.prompt, 600),
    answerText: cleanText(source.answerText, 900),
    context: cleanText(source.context, 200),
    href: cleanText(source.href, 300),
    language: cleanText(source.language, 30)
  };
}

function normalizeEvidence(value) {
  const source = value && typeof value === 'object' ? value : {};
  const kind = EVIDENCE_KINDS.has(source.kind) ? source.kind : '';
  const sourceId = cleanText(source.sourceId, 220);
  if (!kind || !sourceId) return null;
  const at = timestamp(source.at);
  return {
    id: cleanText(source.id, 260) || `${kind}:${sourceId}:${at}`,
    kind,
    sourceId,
    title: cleanText(source.title, 200) || sourceId,
    result: EVIDENCE_RESULTS.has(source.result) ? source.result : 'partial',
    detail: cleanText(source.detail, 700),
    at
  };
}

/** A fresh state is intentionally empty; quiz cards are derived from content. */
export function emptyRecallState() {
  return {version: RECALL_VERSION, cards: {}, history: {}, evidence: []};
}

/** Normalize untrusted/local data without inventing cards or reviews. */
export function normalizeRecallState(value) {
  const source = value && typeof value === 'object' ? value : {};
  const cards = {};
  const rawCards = source.cards && typeof source.cards === 'object' && !Array.isArray(source.cards) ? source.cards : {};
  for (const [id, raw] of Object.entries(rawCards)) {
    if (typeof id !== 'string' || id.length < 1 || id.length > 220) continue;
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    cards[id] = normalizeCard(raw);
  }
  const history = {};
  const rawHistory = source.history && typeof source.history === 'object' && !Array.isArray(source.history) ? source.history : {};
  for (const [key, raw] of Object.entries(rawHistory)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
    const count = integer(raw, 0, 0, 10000);
    if (count) history[key] = count;
  }
  const evidence = [];
  const seenEvidence = new Set();
  for (const item of Array.isArray(source.evidence) ? source.evidence : []) {
    const normalized = normalizeEvidence(item);
    if (!normalized || seenEvidence.has(normalized.id)) continue;
    seenEvidence.add(normalized.id);
    evidence.push(normalized);
  }
  evidence.sort((a, b) => a.at - b.at);
  return {
    version: RECALL_VERSION,
    cards,
    history,
    evidence: evidence.slice(-MAX_EVIDENCE)
  };
}

function readBoards(storage) {
  if (!storage?.getItem) return {};
  for (const key of [RECALL_STORAGE_KEY, RECALL_LEGACY_STORAGE_KEY]) {
    try {
      const raw = storage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch {
      // Try the next key; a broken store should not block a fresh deck.
    }
  }
  return {};
}

export function loadRecallState(storage) {
  return normalizeRecallState(readBoards(storage));
}

export function saveRecallState(storage, state) {
  if (!storage?.setItem) return false;
  const normalized = normalizeRecallState(state);
  try {
    storage.setItem(RECALL_STORAGE_KEY, JSON.stringify(normalized));
    return true;
  } catch {
    return false;
  }
}

/** Stable identity for a quiz inside a lesson or tutorial. */
export function recallCardId(lessonId, sectionIndex) {
  const id = cleanText(lessonId, 160);
  const index = Number(sectionIndex);
  if (!id || !Number.isInteger(index) || index < 0) return '';
  return `${id}::q${index}`;
}

function trackMap(tracks) {
  if (tracks instanceof Map) return tracks;
  if (Array.isArray(tracks)) return new Map(tracks.map(track => [track.id, track]));
  return new Map(Object.values(tracks || {}).map(track => [track.id, track]));
}

/**
 * Turn every quiz section into a recall card. Content remains the source of
 * truth; local state only remembers how a learner did on a stable card id.
 */
export function buildRecallCards(lessons = [], tracks = []) {
  const byTrack = trackMap(tracks);
  const cards = [];
  let position = 0;
  for (const lesson of Array.isArray(lessons) ? lessons : []) {
    if (!lesson?.id) continue;
    const track = byTrack.get(lesson.track);
    const sections = Array.isArray(lesson.sections) ? lesson.sections : [];
    sections.forEach((section, index) => {
      if (!section || section.type !== 'quiz') return;
      if (!section.question || !Array.isArray(section.options) || section.options.length < 2) return;
      if (!Number.isInteger(section.answer) || section.answer < 0 || section.answer >= section.options.length) return;
      const id = recallCardId(lesson.id, index);
      if (!id) return;
      cards.push({
        id,
        kind: 'quiz',
        lessonId: lesson.id,
        lessonTitle: cleanText(lesson.title, 160) || lesson.id,
        trackId: cleanText(lesson.track, 80),
        trackTitle: cleanText(track?.title || lesson.track, 120),
        language: cleanText(track?.language, 30),
        lessonMinutes: integer(lesson.minutes, 0, 0, 10000),
        sectionIndex: index,
        position,
        question: cleanText(section.question, 500),
        options: section.options.map(option => cleanText(option, 300)),
        answer: section.answer,
        explain: cleanText(section.explain, 600)
      });
      position += 1;
    });
  }
  return cards;
}

/**
 * Checkpoint, bug-hunt and failed-test cards live in state rather than in
 * content. They are shaped like quiz cards so one queue and one scheduler can
 * serve both.
 */
export function buildLedgerCards(state) {
  const cards = [];
  let position = 100000;
  const entries = Object.entries(state?.cards || {})
    .filter(([, card]) => card && OPEN_KINDS.has(card.kind) && card.prompt)
    .sort((a, b) => (a[1].lastSeenAt || 0) - (b[1].lastSeenAt || 0));
  for (const [id, card] of entries) {
    cards.push({
      id,
      kind: card.kind,
      lessonId: '',
      lessonTitle: card.context || (card.kind === 'checkpoint' ? 'Checkpoint' : card.kind === 'bug' ? 'Bug hunt' : 'Practice'),
      trackId: 'ledger',
      trackTitle: card.kind === 'checkpoint' ? 'From your checkpoints' : card.kind === 'bug' ? 'From bug hunts' : 'From practice attempts',
      language: card.language,
      lessonMinutes: 0,
      sectionIndex: -1,
      position: position++,
      question: card.prompt,
      options: [],
      answer: -1,
      explain: card.answerText,
      answerText: card.answerText,
      href: card.href,
      always: true,
      open: true
    });
  }
  return cards;
}

/** Completed lesson ids across languages, used to seed a first deck. */
export function completedLessonIds(progress = {}) {
  const completed = progress && typeof progress.completed === 'object' && progress.completed ? progress.completed : {};
  return new Set(Object.keys(completed).map(key => String(key).split(':')[0]).filter(Boolean));
}

function ensureCard(state, cardId) {
  if (!state || typeof state !== 'object') return null;
  if (!cardId || typeof cardId !== 'string') return null;
  state.cards ||= {};
  state.version = RECALL_VERSION;
  const existing = state.cards[cardId];
  state.cards[cardId] = normalizeCard(existing);
  return state.cards[cardId];
}

/** Record a quiz answer without changing the review schedule. */
export function recordRecallChoice(state, cardId, choice, correct, now = Date.now()) {
  const card = ensureCard(state, cardId);
  if (!card) return null;
  const at = timestamp(now) || Date.now();
  card.seen = true;
  card.attempts += 1;
  if (correct) card.correct += 1;
  card.lastResult = correct ? 'correct' : 'wrong';
  card.lastChoice = Number.isInteger(choice) ? choice : -1;
  card.lastSeenAt = at;
  if (!card.reviewedAt) card.dueAt = 0;
  return card;
}

/** Capture an answer from the lesson renderer and persist it immediately. */
export function captureQuizAnswer(storage, cardId, choice, correct, now = Date.now()) {
  const state = loadRecallState(storage);
  const card = recordRecallChoice(state, cardId, choice, correct, now);
  if (!card) return null;
  const saved = saveRecallState(storage, state);
  return {state, card, saved};
}

export function setRecallNote(state, cardId, note) {
  const card = ensureCard(state, cardId);
  if (!card) return false;
  card.note = cleanText(note, 240);
  return true;
}

/** Append one evidence event to the ledger, newest last, newest bounded. */
export function recordEvidence(state, entry) {
  if (!state || typeof state !== 'object') return null;
  const normalized = normalizeEvidence(entry);
  if (!normalized) return null;
  state.evidence ||= [];
  if (state.evidence.some(item => item.id === normalized.id)) return null;
  state.evidence.push(normalized);
  if (state.evidence.length > MAX_EVIDENCE) state.evidence = state.evidence.slice(-MAX_EVIDENCE);
  state.version = RECALL_VERSION;
  return normalized;
}

function recentEvidence(state, sourceId, result, at, windowMs) {
  return (state.evidence || []).some(item =>
    item.sourceId === sourceId &&
    item.result === result &&
    at - item.at >= 0 &&
    at - item.at < windowMs
  );
}

function ledgerCard(state, id, fields, at) {
  const card = ensureCard(state, id);
  if (!card) return null;
  card.kind = fields.kind;
  card.prompt = cleanText(fields.prompt, 600);
  card.answerText = cleanText(fields.answerText, 900);
  card.context = cleanText(fields.context, 200);
  card.href = cleanText(fields.href, 300);
  card.language = cleanText(fields.language, 30);
  card.seen = true;
  card.attempts += 1;
  if (fields.passed) card.correct += 1;
  card.lastResult = fields.passed ? 'correct' : 'wrong';
  card.lastSeenAt = at;
  card.lastChoice = -1;
  if (!card.reviewedAt) card.dueAt = 0;
  return card;
}

function persistLedger(storage, state, card, entry) {
  const saved = saveRecallState(storage, state);
  return {state, card, entry, saved};
}

/**
 * A checkpoint result is stronger memory evidence than a multiple-choice
 * answer. One card per lesson and language holds the latest attempt.
 */
export function captureCheckpointOutcome(storage, {
  lessonId,
  lessonTitle,
  language = 'javascript',
  prompt = '',
  passed = false,
  detail = '',
  now = Date.now()
} = {}) {
  const id = `checkpoint::${cleanText(lessonId, 160)}::${cleanText(language, 30) || 'javascript'}`;
  if (!cleanText(lessonId, 160)) return null;
  const state = loadRecallState(storage);
  const at = timestamp(now) || Date.now();
  const result = passed ? 'pass' : 'fail';
  if (recentEvidence(state, id, result, at, 20 * MINUTE_MS)) return null;
  const title = cleanText(lessonTitle, 160) || 'Checkpoint';
  const entry = recordEvidence(state, {
    kind: 'checkpoint',
    sourceId: id,
    title,
    result,
    detail: cleanText(detail, 700),
    at
  });
  const card = ledgerCard(state, id, {
    kind: 'checkpoint',
    prompt: passed
      ? `How did you get "${title}" to pass? Say the key step before you look.`
      : `The checkpoint for "${title}" has not passed yet. What is the first thing you would change?`,
    answerText: passed
      ? `You passed this checkpoint${detail ? `: ${detail}` : ''}. Rewrite the key line from memory, then compare it with your draft.`
      : `The last check did not pass${detail ? `: ${detail}` : ''}. Name the mismatch, then edit one line and run it again.`,
    context: title,
    href: `./learn.html?${new URLSearchParams({lesson: lessonId, language})}`,
    language,
    passed
  }, at);
  if (!card) return null;
  return persistLedger(storage, state, card, entry);
}

/**
 * Failed practice cases become one card per problem. The card is about the
 * gap between expected and actual, not about memorising the test input.
 */
export function captureTestOutcome(storage, {
  slug,
  title,
  language = 'javascript',
  passed = false,
  failed = [],
  detail = '',
  now = Date.now()
} = {}) {
  const cleanSlug = cleanText(slug, 160);
  if (!cleanSlug) return null;
  const id = `problem::${cleanSlug}`;
  const state = loadRecallState(storage);
  const at = timestamp(now) || Date.now();
  const result = passed ? 'pass' : 'fail';
  if (recentEvidence(state, id, result, at, 30 * MINUTE_MS)) return null;
  const label = cleanText(title, 160) || cleanSlug;
  const failing = (Array.isArray(failed) ? failed : []).map(item => cleanText(item, 240)).filter(Boolean);
  const summary = cleanText(detail, 700) || failing.slice(0, 2).join(' · ');
  const entry = recordEvidence(state, {
    kind: 'tests',
    sourceId: id,
    title: label,
    result,
    detail: summary,
    at
  });
  const card = ledgerCard(state, id, {
    kind: 'problem',
    prompt: passed
      ? `You passed "${label}". What invariant made the loop correct?`
      : `A published case still fails for "${label}". What has to change, and why?`,
    answerText: passed
      ? `All published examples passed. Describe the invariant or boundary you would reuse on the next problem.${summary ? ` Last run: ${summary}` : ''}`
      : `Failing case: ${summary || 'check the expected and actual values'}. Name the first line where they diverge before editing.`,
    context: label,
    href: `./problems-v2.html?${new URLSearchParams({p: cleanSlug, language, mode: 'problem'})}`,
    language,
    passed
  }, at);
  if (!card) return null;
  return persistLedger(storage, state, card, entry);
}

/** A bug-hunt attempt, including whether the learner named the root cause. */
export function captureBugOutcome(storage, {
  packId,
  title,
  language = 'javascript',
  passed = false,
  diagnosisMatched = false,
  diagnosis = '',
  reference = '',
  now = Date.now()
} = {}) {
  const cleanId = cleanText(packId, 120);
  if (!cleanId) return null;
  const id = `bug::${cleanId}`;
  const state = loadRecallState(storage);
  const at = timestamp(now) || Date.now();
  const result = passed && diagnosisMatched ? 'pass' : passed || diagnosisMatched ? 'partial' : 'fail';
  if (recentEvidence(state, id, result, at, 20 * MINUTE_MS)) return null;
  const label = cleanText(title, 160) || cleanId;
  const entry = recordEvidence(state, {
    kind: 'bug',
    sourceId: id,
    title: label,
    result,
    detail: [passed ? 'tests passed' : 'tests failing', diagnosisMatched ? 'root cause named' : 'root cause not named yet'].join(' · '),
    at
  });
  const card = ledgerCard(state, id, {
    kind: 'bug',
    prompt: `In "${label}", what was the root cause?`,
    answerText: reference || diagnosis || 'Name the misleading line and the rule it broke.',
    context: label,
    href: `./bug-hunt.html?${new URLSearchParams({pack: cleanId})}`,
    language,
    passed: result === 'pass'
  }, at);
  if (!card) return null;
  return persistLedger(storage, state, card, entry);
}

/**
 * Short, humane intervals for code concepts:
 * again: 10 minutes, hard: 1 day, good: 2 days, easy: 4 days.
 * Later reviews grow with the ease factor; a hard card grows gently.
 */
export function reviewRecallCard(state, cardId, ratingId, now = Date.now()) {
  const rating = ratingById.get(ratingId);
  const card = ensureCard(state, cardId);
  if (!rating || !card) return null;
  const at = timestamp(now) || Date.now();
  const quality = rating.quality;
  card.ease = clamp(card.ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)), 1.3, 3);
  let interval;
  if (quality < 3) {
    card.repetitions = 0;
    card.lapses += 1;
    interval = 10;
  } else {
    if (card.repetitions === 0) interval = rating.id === 'easy' ? 5760 : rating.id === 'hard' ? 1440 : 2880;
    else if (card.repetitions === 1) interval = rating.id === 'easy' ? 10080 : rating.id === 'hard' ? 2880 : 5760;
    else interval = Math.round(card.intervalMinutes * card.ease * (rating.id === 'easy' ? 1.3 : rating.id === 'hard' ? 0.8 : 1));
    card.repetitions += 1;
  }
  card.intervalMinutes = integer(interval, 10, 10, 365 * 1440);
  card.intervals += 1;
  card.reviewedAt = at;
  card.lastRating = rating.id;
  card.lastSeenAt = at;
  card.dueAt = at + card.intervalMinutes * MINUTE_MS;
  const key = dateKey(at);
  if (key) {
    state.history ||= {};
    state.history[key] = integer(state.history[key], 0, 0, 10000) + 1;
  }
  return card;
}

function availableSet(cards, state, completedIds, scope) {
  const completed = completedIds instanceof Set ? completedIds : new Set(completedIds || []);
  return cards.filter(card => {
    if (scope === 'all') return true;
    if (card.always) return true;
    return Boolean(state.cards[card.id]?.seen) || completed.has(card.lessonId);
  });
}

export function availableRecallCards(state, cards, {completedIds = new Set(), scope = 'completed'} = {}) {
  return availableSet(Array.isArray(cards) ? cards : [], state, completedIds, scope);
}

export function dueRecallCards(state, cards, now = Date.now()) {
  const at = timestamp(now) || Date.now();
  return (Array.isArray(cards) ? cards : [])
    .filter(card => {
      const saved = state.cards?.[card.id];
      return saved?.reviewedAt > 0 && saved.dueAt > 0 && saved.dueAt <= at;
    })
    .sort((a, b) => (state.cards[a.id]?.dueAt || 0) - (state.cards[b.id]?.dueAt || 0) || a.position - b.position);
}

export function newRecallCards(state, cards, {completedIds = new Set(), scope = 'completed', priorityLessonId = ''} = {}) {
  return availableRecallCards(state, cards, {completedIds, scope})
    .filter(card => !state.cards?.[card.id]?.reviewedAt)
    .sort((a, b) => {
      const aWrong = state.cards?.[a.id]?.lastResult === 'wrong' ? 0 : 1;
      const bWrong = state.cards?.[b.id]?.lastResult === 'wrong' ? 0 : 1;
      const aPriority = priorityLessonId && a.lessonId === priorityLessonId ? 0 : 1;
      const bPriority = priorityLessonId && b.lessonId === priorityLessonId ? 0 : 1;
      return aWrong - bWrong || aPriority - bPriority || a.position - b.position;
    });
}

/** Due cards first, then cards whose first review has not happened yet. */
export function recallQueue(state, cards, {completedIds = new Set(), scope = 'completed', priorityLessonId = '', now = Date.now(), limit = RECALL_SESSION_LIMIT} = {}) {
  const safeLimit = Math.max(1, Math.min(20, Number(limit) || RECALL_SESSION_LIMIT));
  const queue = dueRecallCards(state, cards, now).slice(0, safeLimit);
  const seen = new Set(queue.map(card => card.id));
  for (const card of newRecallCards(state, cards, {completedIds, scope, priorityLessonId})) {
    if (queue.length >= safeLimit) break;
    if (!seen.has(card.id)) {
      queue.push(card);
      seen.add(card.id);
    }
  }
  return queue;
}

export function historyDays(state, days = 7, now = Date.now()) {
  const count = Math.max(1, Math.min(30, Number(days) || 7));
  const today = new Date(timestamp(now) || Date.now());
  const result = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset, 12, 0, 0, 0);
    const key = dateKey(date.getTime());
    result.push({
      key,
      label: ['S', 'M', 'T', 'W', 'T', 'F', 'S'][date.getDay()],
      count: integer(state.history?.[key], 0, 0, 10000),
      isToday: offset === 0
    });
  }
  return result;
}

export function recallSummary(state, cards, {completedIds = new Set(), scope = 'completed', now = Date.now()} = {}) {
  const available = availableRecallCards(state, cards, {completedIds, scope});
  const due = dueRecallCards(state, cards, now);
  const fresh = newRecallCards(state, cards, {completedIds, scope});
  const nextDueAt = Object.values(state.cards || {})
    .map(card => card.dueAt)
    .filter(at => at > (timestamp(now) || Date.now()))
    .sort((a, b) => a - b)[0] || 0;
  return {
    available: available.length,
    due: due.length,
    new: fresh.length,
    reviewedToday: integer(state.history?.[dateKey(timestamp(now) || Date.now())], 0, 0, 10000),
    nextDueAt,
    history: historyDays(state, 7, now)
  };
}

export function recallRating(id) {
  return ratingById.get(String(id || '')) || null;
}

/** Preview the next interval without touching the learner's card. */
export function previewReviewInterval(state, cardId, ratingId, now = Date.now()) {
  if (!ratingById.has(ratingId)) return 0;
  const source = state?.cards?.[cardId];
  const preview = reviewRecallCard({cards: {preview: normalizeCard(source)}, history: {}}, 'preview', ratingId, now);
  return preview?.intervalMinutes || 0;
}

export function formatRecallInterval(minutes) {
  const value = Math.max(0, Math.round(Number(minutes) || 0));
  if (value < 60) return `${value}m`;
  if (value < 1440) return `${Math.round(value / 60)}h`;
  if (value < 10080) return `${Math.round(value / 1440)}d`;
  if (value < 43200) return `${Math.round(value / 10080)}w`;
  return `${Math.round(value / 43200)}mo`;
}

export function formatNextDue(now, at = 0) {
  const target = timestamp(at);
  const from = timestamp(now) || Date.now();
  if (!target) return 'not scheduled';
  const minutes = Math.round((target - from) / MINUTE_MS);
  if (minutes <= 0) return 'due now';
  if (minutes < 60) return `in ${minutes}m`;
  if (minutes < 1440) return `in ${Math.round(minutes / 60)}h`;
  return `in ${Math.round(minutes / 1440)}d`;
}
