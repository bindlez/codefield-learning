// Motion mode's routes and state transitions.
//
// Keep this file free of DOM access: the guide UI imports it, and the route
// matching rules are exercised without a browser. A trail is deliberately a
// suggestion. Nothing here can lock a page, require a score, or make a step
// unreachable; every step either has a real route or is the final reflection.

export const MOTION_STORAGE_KEY = 'codefield.motion.v1';

const trail = (id, title, short, blurb, steps, language = 'javascript') => ({id, title, short, blurb, steps, language});

export const MOTION_TRAILS = [
  trail(
    'foundations',
    'First steps in code',
    'First steps',
    'A small first loop: choose a direction, read one idea, try it, then apply it.',
    [
      {
        id: 'map',
        kind: 'ORIENT',
        title: 'Choose a direction',
        body: 'Start at the path map. You do not have to finish a path; Motion only needs one lesson to work with.',
        cta: 'Open the path map',
        onPageCta: 'Show me the paths',
        href: './learning-paths.html?path=foundations&language=javascript',
        match: {path: 'learning-paths.html', params: {path: 'foundations'}},
        target: '.paths-browser'
      },
      {
        id: 'read',
        kind: 'READ',
        title: 'Read the values lesson',
        body: 'Values, types, and the console. Read at your pace; the lesson saves where you are.',
        cta: 'Open the lesson',
        onPageCta: 'Find the reading',
        href: './learn.html?lesson=values-types&language=javascript',
        match: {path: 'learn.html', params: {lesson: 'values-types'}},
        target: '.lesson-main'
      },
      {
        id: 'try',
        kind: 'TRY',
        title: 'Try the checkpoint',
        body: 'Make one small repair in the lab. If it fails, the first-error triage stays available; nothing is timed.',
        cta: 'Open the lab',
        onPageCta: 'Show me the lab',
        href: './learn.html?lesson=values-types&language=javascript',
        match: {path: 'learn.html', params: {lesson: 'values-types'}},
        target: '.book-lab, .checkpoint',
        focus: 'lab'
      },
      {
        id: 'practice',
        kind: 'APPLY',
        title: 'Apply it in Two Sum',
        body: 'Use the idea on a real problem. Open the statement or ask for a hint without leaving Motion.',
        cta: 'Open Two Sum',
        onPageCta: 'Show me the problem',
        href: './problems-v2.html?p=two-sum&language=javascript&mode=problem',
        match: {path: 'problems-v2.html', params: {p: 'two-sum', language: 'javascript'}},
        target: 'main'
      },
      {
        id: 'close',
        kind: 'CLOSE',
        title: 'Close the loop',
        body: 'You completed a read → try → apply loop. Stop here, or choose another direction. Freestyle browsing is always allowed.',
        cta: 'Practice another pattern',
        href: './problems-v2.html?mode=problem&language=javascript'
      }
    ]
  ),
  trail(
    'patterns',
    'Pattern Lab',
    'Patterns',
    'For when the basics click: one pattern, one lab, one problem, then a clean stop.',
    [
      {
        id: 'map',
        kind: 'ORIENT',
        title: 'Open the hash-map path',
        body: 'See where hash maps sit in the pattern map. Pick any lesson you like; this trail is a shortcut, not a gate.',
        cta: 'Open Pattern Lab',
        onPageCta: 'Show me the path',
        href: './learning-paths.html?path=hashing&language=javascript',
        match: {path: 'learning-paths.html', params: {path: 'hashing'}},
        target: '.paths-browser'
      },
      {
        id: 'read',
        kind: 'READ',
        title: 'Read the hash-map lesson',
        body: 'Start with the pair-checking shape, then replace the inner scan with a lookup. The cost explanation is the important part.',
        cta: 'Open the lesson',
        onPageCta: 'Find the reading',
        href: './learn.html?lesson=hash-maps&language=javascript',
        match: {path: 'learn.html', params: {lesson: 'hash-maps'}},
        target: '.lesson-main'
      },
      {
        id: 'try',
        kind: 'TRY',
        title: 'Try the repeat-id lab',
        body: 'Use a Set to find the first repeated id. A failed check gives you a triage question, not a penalty.',
        cta: 'Open the lab',
        onPageCta: 'Show me the lab',
        href: './learn.html?lesson=hash-maps&language=javascript',
        match: {path: 'learn.html', params: {lesson: 'hash-maps'}},
        target: '.book-lab, .checkpoint',
        focus: 'lab'
      },
      {
        id: 'practice',
        kind: 'APPLY',
        title: 'Apply it in Two Sum',
        body: 'The one-pass lookup is exactly the pattern you just read. Decide what to store before you write the loop.',
        cta: 'Open Two Sum',
        onPageCta: 'Show me the problem',
        href: './problems-v2.html?p=two-sum&language=javascript&mode=problem',
        match: {path: 'problems-v2.html', params: {p: 'two-sum', language: 'javascript'}},
        target: 'main'
      },
      {
        id: 'close',
        kind: 'CLOSE',
        title: 'Close the loop',
        body: 'You moved from a pattern to a working solution. Move on, revisit, or wander freely; Motion keeps the next stop ready without taking the wheel.',
        cta: 'Practice another pattern',
        href: './problems-v2.html?mode=problem&language=javascript'
      }
    ]
  ),
  trail(
    'rust',
    'Rust quick start',
    'Rust',
    'A compiled-language loop: read one concept, repair one lab, then apply it with the compiler as a guide.',
    [
      {
        id: 'read',
        kind: 'READ',
        title: 'Read Rust first steps',
        body: 'Meet values, bindings, and the compiler feedback loop. Rust rewards reading the first error before changing code.',
        cta: 'Open the Rust lesson',
        onPageCta: 'Find the reading',
        href: './learn.html?lesson=rust-first-steps&language=rust',
        match: {path: 'learn.html', params: {lesson: 'rust-first-steps'}},
        target: '.lesson-main'
      },
      {
        id: 'try',
        kind: 'TRY',
        title: 'Try the Rust lab',
        body: 'Make one small change and run it. If the compiler stops you, use the first-error triage instead of guessing at the whole file.',
        cta: 'Open the lab',
        onPageCta: 'Show me the lab',
        href: './learn.html?lesson=rust-first-steps&language=rust',
        match: {path: 'learn.html', params: {lesson: 'rust-first-steps'}},
        target: '.book-lab, .checkpoint',
        focus: 'lab'
      },
      {
        id: 'practice',
        kind: 'APPLY',
        title: 'Apply it in Rust',
        body: 'Solve Two Sum with Rust. Keep the same small loop: state the invariant, write one change, then let the compiler check it.',
        cta: 'Open Two Sum in Rust',
        onPageCta: 'Show me the problem',
        href: './problems-v2.html?p=two-sum&language=rust&mode=problem',
        match: {path: 'problems-v2.html', params: {p: 'two-sum', language: 'rust'}},
        target: 'main'
      },
      {
        id: 'close',
        kind: 'CLOSE',
        title: 'Close the loop',
        body: 'You read, repaired, and applied one Rust idea. Stop here or try another language; the rest of the workspace stays open.',
        cta: 'Practice another pattern',
        href: './problems-v2.html?mode=problem&language=rust'
      }
    ],
    'rust'
  )
];

export function defaultMotionState() {
  return {
    active: false,
    trailId: MOTION_TRAILS[0].id,
    stepIndex: 0,
    done: [],
    collapsed: false,
    trailPinned: false
  };
}

export function trailById(id) {
  return MOTION_TRAILS.find(candidate => candidate.id === id) || MOTION_TRAILS[0];
}

export function normalizeMotionState(raw) {
  const fallback = defaultMotionState();
  if (!raw || typeof raw !== 'object') return fallback;
  const selected = trailById(raw.trailId);
  const stepIndex = Number.isInteger(raw.stepIndex)
    ? Math.max(0, Math.min(selected.steps.length - 1, raw.stepIndex))
    : 0;
  const validIds = new Set(selected.steps.map(step => step.id));
  const done = Array.isArray(raw.done)
    ? [...new Set(raw.done.filter(id => typeof id === 'string' && validIds.has(id)))]
    : [];
  return {
    active: raw.active === true,
    trailId: selected.id,
    stepIndex,
    done,
    collapsed: raw.collapsed === true,
    trailPinned: raw.trailPinned === true
  };
}

export function routeFacts(href = '') {
  let url;
  try {
    url = new URL(href, 'https://codefield.invalid/app/');
  } catch {
    return {path: '', params: {}, hash: '', href: ''};
  }
  return {
    path: url.pathname.split('/').pop() || 'index.html',
    params: Object.fromEntries(url.searchParams.entries()),
    hash: url.hash,
    href: `${url.pathname}${url.search}${url.hash}`
  };
}

export function matchesStepRoute(step, facts) {
  if (!step.match || !facts) return false;
  if (step.match.path !== facts.path) return false;
  for (const [key, value] of Object.entries(step.match.params || {})) {
    if (facts.params?.[key] !== value) return false;
  }
  return true;
}

export function matchingStepIndices(trail, facts) {
  return trail.steps
    .map((step, index) => matchesStepRoute(step, facts) ? index : -1)
    .filter(index => index >= 0);
}

export function syncStepIndex(state, trail, facts) {
  if (!state?.active) return state;
  if (isTrailComplete(state, trail)) return state;
  const last = trail.steps.length - 1;
  if (state.stepIndex === last) return state;
  const matches = matchingStepIndices(trail, facts);
  if (!matches.length || matches.includes(state.stepIndex)) return state;
  // Only adopt the route on first contact with the trail. Once a learner has
  // moved to another stop, a visit to an earlier page is exploration, not a
  // reason to silently drag them backward.
  if (state.stepIndex !== 0) return state;
  return {...state, stepIndex: matches[0]};
}

export function advanceMotionState(state, trail, direction) {
  const next = {
    ...state,
    done: Array.isArray(state.done) ? [...state.done] : []
  };
  if (direction > 0) {
    const current = trail.steps[state.stepIndex];
    if (current && !next.done.includes(current.id)) next.done.push(current.id);
    next.stepIndex = Math.min(trail.steps.length - 1, state.stepIndex + 1);
  } else {
    next.stepIndex = Math.max(0, state.stepIndex - 1);
  }
  return next;
}

export function isTrailComplete(state, trail) {
  if (!state?.active) return false;
  const done = new Set(state.done || []);
  // A contextual start may legitimately skip an earlier orientation stop.
  // Reaching and finishing the final stop is the real completion boundary;
  // progress still reports the stops actually visited.
  const last = trail.steps[trail.steps.length - 1];
  return !!last && done.has(last.id);
}

export function stepIsDone(state, step) {
  return Array.isArray(state.done) && state.done.includes(step.id);
}

// The guide shows one primary action. Its label changes as the learner moves
// through the same stop: ask to see the work, then move to the next stop.
export function motionPrimaryLabel({step, isFinal, onPage, offTrail, started, visited}) {
  if (!step) return 'Next stop →';
  if (isFinal) return 'Finish trail';
  if (onPage && step.target) return visited ? 'Next stop →' : step.onPageCta || 'Show me';
  if (offTrail && started) return `Continue to ${step.title.toLowerCase()}`;
  return step.cta;
}
