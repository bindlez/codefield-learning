// Compact trace replay for the live-result header.
//
// The existing Auto-run switch runs the source and records one trace. This
// checkbox replays that same canonical trace for ten seconds, then clears
// itself. It never starts a second program run and it never invents steps.

const STORAGE_KEY = 'codefield.playground.traceLoop.v1';
const REPLAY_MS = 10000;
const STEP_MS = 420;

function lastPlayableIndex(steps) {
  let index = steps.length - 1;
  while (index > 0 && steps[index]?.event === 'end') index -= 1;
  return Math.max(0, index);
}

export function mountTraceLoop(host, options = {}) {
  if (!host) return null;

  const label = document.createElement('label');
  label.className = 'trace-loop-inline';
  label.title = 'Replay the recorded trace for 10 seconds, then stop';
  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.setAttribute('aria-label', 'Loop the recorded trace for 10 seconds');
  const copy = document.createElement('span');
  copy.textContent = 'Loop 10s';
  label.append(toggle, copy);
  host.append(label);

  let model = null;
  let unsubscribe = null;
  let stepTimer = 0;
  let deadlineTimer = 0;
  let generation = 0;
  let enabled = false;
  let playing = false;
  let sessionEnd = 0;
  try { enabled = localStorage.getItem(STORAGE_KEY) === '1'; } catch {}
  toggle.checked = enabled;

  const steps = () => Array.isArray(model?.steps) ? model.steps : [];
  const last = () => lastPlayableIndex(steps());
  const ready = () => steps().length > 1 && !model?.stale;
  function currentIndex() {
    if (!steps().length) return 0;
    return Math.max(0, Math.min(last(), Number(model?.stepIndex) || 0));
  }

  function paint() {
    const hasTrace = ready();
    toggle.disabled = !hasTrace;
    host.dataset.playing = String(playing);
    host.dataset.ready = String(hasTrace);
    label.classList.toggle('is-playing', playing);
    toggle.checked = enabled;
    label.title = !hasTrace
      ? 'Run the code once to record a trace'
      : playing
        ? 'Replaying the trace for 10 seconds'
        : 'Replay the recorded trace for 10 seconds, then stop';
  }

  function clearTimers() {
    clearTimeout(stepTimer);
    clearTimeout(deadlineTimer);
    stepTimer = 0;
    deadlineTimer = 0;
  }

  function saveEnabled() {
    try { localStorage.setItem(STORAGE_KEY, enabled ? '1' : '0'); } catch {}
  }

  function stop({ keepEnabled = true } = {}) {
    generation += 1;
    playing = false;
    clearTimers();
    if (!keepEnabled) {
      enabled = false;
      saveEnabled();
    }
    paint();
  }

  function finish() {
    // A session ends on the program's final playable step, not halfway through
    // the loop body, so the rail still explains the result after it stops.
    const end = last();
    if (typeof options.onStep === 'function') options.onStep(end);
    else if (typeof model?.selectStep === 'function') model.selectStep(end);
    stop({ keepEnabled: false });
  }

  function advance(token) {
    if (!playing || token !== generation) return;
    if (Date.now() >= sessionEnd) {
      finish();
      return;
    }
    const next = currentIndex() >= last() ? 0 : currentIndex() + 1;
    if (typeof options.onStep === 'function') options.onStep(next);
    else if (typeof model?.selectStep === 'function') model.selectStep(next);
    paint();
    stepTimer = setTimeout(() => advance(token), STEP_MS);
  }

  function start() {
    if (!enabled || playing) { paint(); return; }
    if (!ready()) { paint(); return; }
    generation += 1;
    const token = generation;
    playing = true;
    clearTimers();
    sessionEnd = Date.now() + REPLAY_MS;
    if (typeof options.onStep === 'function') options.onStep(0);
    else if (typeof model?.selectStep === 'function') model.selectStep(0);
    paint();
    deadlineTimer = setTimeout(finish, REPLAY_MS);
    advance(token);
  }

  toggle.onchange = () => {
    enabled = toggle.checked;
    saveEnabled();
    if (enabled) start();
    else stop({ keepEnabled: false });
  };

  function bind() {
    unsubscribe?.();
    unsubscribe = null;
    model = options.getModel?.() || null;
    if (model?.subscribe) {
      unsubscribe = model.subscribe(reason => {
        if (reason === 'step') { paint(); return; }
        if (!['source', 'trace', 'steps', 'language'].includes(reason)) return;
        // A new source or trace invalidates the current ten-second session.
        if (playing) stop({ keepEnabled: enabled });
        if (reason === 'source') {
          paint();
          return;
        }
        paint();
        if (enabled && ready()) {
          clearTimeout(stepTimer);
          stepTimer = setTimeout(() => { if (enabled && !playing) start(); }, 160);
        }
      });
    }
    paint();
    if (enabled && ready()) setTimeout(() => { if (enabled && !playing) start(); }, 0);
  }

  bind();
  paint();

  return {
    element: label,
    attach: bind,
    refresh: paint,
    start,
    stop,
    destroy() {
      unsubscribe?.();
      stop({ keepEnabled: false });
      label.remove();
    }
  };
}
