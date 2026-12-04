import {DEMO} from './demo-content.js';
import {createEditor} from './workspace-editor.js';
import {tokenizeJavaScript} from '../src/languages/javascript.js';
import {runProgram} from './languages.js';
import {instrumentPracticeJavaScript} from './trace.js';
import {traceFromPracticeLogs} from './practice-trace.js';
import {mountExecutionScene} from './execution-scene.js';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const scenes = [...document.querySelectorAll('.demo-scene')];
const sceneStarts = [];
let cursor = 0;
for (const scene of DEMO.scenes) {
  sceneStarts.push(cursor);
  cursor += scene.duration;
}
const totalDuration = cursor;
const sceneIndex = new Map(DEMO.scenes.map((scene, index) => [scene.id, index]));
const lastIndex = DEMO.scenes.length - 1;

const ui = {
  progress: $('#demo-progress'),
  time: $('#demo-time'),
  cues: $('#demo-cues'),
  cueScene: $('#cue-scene'),
  cueCopy: $('#cue-copy'),
  cueNarration: $('#cue-narration'),
  cueRuntime: $('#cue-runtime'),
  play: $('#demo-play'),
  reset: $('#demo-reset'),
  begin: $('#demo-begin'),
  run: $('#demo-run'),
  trace: $('#demo-trace'),
  output: $('#demo-output'),
  status: $('#run-status'),
  peaks: $('#demo-peaks'),
  frames: $('#demo-frames'),
  note: $('#run-note'),
  traceHost: $('#demo-trace-host'),
  traceFrames: $('#trace-frame-count'),
  feedback: $('#boundary-feedback'),
  replay: $('#demo-replay')
};

let editor = null;
let trace = null;
let traceScene = null;
let busy = false;
let runToken = 0;
let resetting = false;
let quizAnswered = false;

let activeIndex = 0;
let isPlaying = false;
let baseElapsed = 0;
let resumeAt = 0;
let autoTimer = 0;
let runTimer = 0;
let quizTimer = 0;
let clockTimer = 0;

const useRecordView = new URLSearchParams(location.search).get('record') === '1';
if (useRecordView) document.body.classList.add('record');

const formatTime = seconds => {
  const value = Math.max(0, Math.round(Number(seconds) || 0));
  return `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;
};

function setStatus(label, state = 'ready') {
  if (!ui.status) return;
  ui.status.textContent = label;
  ui.status.dataset.state = state;
}

function setOutput(value, placeholder = false) {
  if (!ui.output) return;
  if (placeholder) {
    ui.output.innerHTML = `<span class="run-placeholder">${value}</span>`;
    return;
  }
  ui.output.textContent = value;
}

function setPlayLabel() {
  if (!ui.play) return;
  if (isPlaying) {
    ui.play.textContent = '❚❚ Pause';
  } else if (activeIndex === lastIndex && baseElapsed >= DEMO.scenes[lastIndex].duration) {
    ui.play.textContent = '↻ Replay';
  } else {
    ui.play.textContent = '▶ Play demo';
  }
}

function updateClock() {
  const scene = DEMO.scenes[activeIndex];
  const elapsed = Math.min(scene.duration, isPlaying ? baseElapsed + (performance.now() - resumeAt) / 1000 : baseElapsed);
  const total = sceneStarts[activeIndex] + elapsed;
  if (ui.time) ui.time.innerHTML = `${formatTime(total)} <em>/ ${formatTime(totalDuration)}</em>`;
  if (ui.progress) ui.progress.style.width = `${Math.min(100, total / totalDuration * 100)}%`;
}

function updateCues() {
  const scene = DEMO.scenes[activeIndex];
  if (!scene) return;
  ui.cueScene.textContent = `${scene.number} / ${String(DEMO.scenes.length).padStart(2, '0')}`;
  ui.cueCopy.textContent = scene.cue;
  ui.cueNarration.textContent = scene.narration;
  ui.cueRuntime.textContent = formatTime(scene.duration);
}

function clearTimers() {
  clearTimeout(autoTimer);
  clearTimeout(runTimer);
  clearTimeout(quizTimer);
  autoTimer = 0;
  runTimer = 0;
  quizTimer = 0;
}

function scheduleAuto() {
  clearTimeout(autoTimer);
  if (!isPlaying) return;
  const scene = DEMO.scenes[activeIndex];
  const remaining = Math.max(0, scene.duration - baseElapsed);
  autoTimer = setTimeout(() => {
    if (!isPlaying) return;
    if (activeIndex < lastIndex) {
      showScene(activeIndex + 1);
      return;
    }
    baseElapsed = DEMO.scenes[lastIndex].duration;
    isPlaying = false;
    clearTimers();
    updateClock();
    setPlayLabel();
    $('#demo-play')?.focus({preventScroll: true});
  }, remaining * 1000);
}

function scheduleSceneAction() {
  const scene = DEMO.scenes[activeIndex];
  clearTimeout(runTimer);
  clearTimeout(quizTimer);
  if (!isPlaying) return;
  if (scene.id === 'write' && !trace) {
    runTimer = setTimeout(() => {
      if (!isPlaying || activeIndex !== sceneIndex.get('write')) return;
      runDemo();
    }, 1100);
  }
  if (scene.id === 'learn' && !quizAnswered) {
    quizTimer = setTimeout(() => {
      if (!isPlaying || activeIndex !== sceneIndex.get('learn') || quizAnswered) return;
      answerBoundary(2);
    }, 9000);
  }
}

function destroyTrace() {
  traceScene?.destroy?.();
  traceScene = null;
  if (ui.traceHost) ui.traceHost.replaceChildren();
}

function renderTrace() {
  if (!ui.traceHost || activeIndex !== sceneIndex.get('see')) return;
  destroyTrace();
  const available = Boolean(trace?.steps?.length);
  traceScene = mountExecutionScene(ui.traceHost, {
    title: 'Peak scan / one pass',
    subtitle: 'Seven readings, two comparisons, and the list that grows.',
    source: available ? trace.source || DEMO.code : DEMO.code,
    steps: available ? trace.steps : []
  });
  if (!available) {
    if (ui.traceFrames) ui.traceFrames.textContent = '—';
    traceScene.clear('Run the loop in the previous scene to wake this trace.', DEMO.code);
    return;
  }
  traceScene.setSteps(trace.steps, trace.source || DEMO.code, 0);
  if (ui.traceFrames) ui.traceFrames.textContent = String(trace.steps.length);
  window.setTimeout(() => {
    if (activeIndex === sceneIndex.get('see') && traceScene) traceScene.play({restart: true});
  }, 500);
}

function showScene(index, {initial = false} = {}) {
  const next = Math.max(0, Math.min(lastIndex, Number(index) || 0));
  clearTimers();
  if (activeIndex === sceneIndex.get('see') && !initial) destroyTrace();
  activeIndex = next;
  baseElapsed = 0;
  resumeAt = performance.now();

  scenes.forEach((scene, i) => {
    const active = i === activeIndex;
    scene.hidden = !active;
    scene.classList.toggle('is-active', active);
    if (active) scene.scrollTop = 0;
  });

  const scene = DEMO.scenes[activeIndex];
  document.body.dataset.scene = scene.id;
  updateCues();
  updateClock();
  setPlayLabel();
  if (!useRecordView) {
    const url = new URL(location.href);
    url.searchParams.set('scene', scene.id);
    history.replaceState(null, '', url);
  }
  if (scene.id === 'see') {
    setTimeout(renderTrace, 30);
  }
  scheduleAuto();
  scheduleSceneAction();
}

function pause() {
  if (!isPlaying) return;
  const scene = DEMO.scenes[activeIndex];
  baseElapsed = Math.min(scene.duration, baseElapsed + (performance.now() - resumeAt) / 1000);
  isPlaying = false;
  clearTimers();
  updateClock();
  setPlayLabel();
}

function play() {
  if (activeIndex === lastIndex && baseElapsed >= DEMO.scenes[lastIndex].duration) {
    showScene(0);
  }
  isPlaying = true;
  resumeAt = performance.now();
  setPlayLabel();
  scheduleAuto();
  scheduleSceneAction();
}

function togglePlay() {
  if (isPlaying) pause();
  else play();
}

function runDemo() {
  if (busy || !editor) return;
  const token = ++runToken;
  busy = true;
  trace = null;
  destroyTrace();
  if (ui.run) ui.run.disabled = true;
  if (ui.trace) ui.trace.disabled = true;
  setStatus('RUNNING', 'running');
  setOutput('Scanning the signal…', false);
  if (ui.peaks) ui.peaks.textContent = '—';
  if (ui.frames) ui.frames.textContent = '—';
  if (ui.traceFrames) ui.traceFrames.textContent = '—';
  if (ui.note) ui.note.textContent = 'Running the source and recording observations…';

  const source = editor.getValue();
  const started = performance.now();

  Promise.all([
    runProgram('javascript', source),
    (async () => {
      try {
        return await runProgram('javascript', instrumentPracticeJavaScript(source, true).code);
      } catch (error) {
        return {ok: false, output: '', error: error.message};
      }
    })()
  ]).then(async ([clean, observed]) => {
    const minimum = 420 - (performance.now() - started);
    if (minimum > 0) await new Promise(resolve => setTimeout(resolve, minimum));
    if (token !== runToken) return;

    if (!clean.ok) {
      setStatus('ERROR', 'error');
      setOutput(clean.error || 'The run could not complete.');
      if (ui.note) ui.note.textContent = 'The execution service returned an error. Edit the code and run again.';
      return;
    }

    if (editor.getValue() !== source) {
      setStatus('READY');
      setOutput('Source changed while the run was in flight. Run again.', true);
      if (ui.note) ui.note.textContent = 'The trace will always describe the source it was recorded from.';
      return;
    }

    const output = String(clean.output || '').trim();
    setOutput(output || '(no output)');
    setStatus('COMPLETE', 'complete');
    const peakMatch = output.match(/\[([\s\S]*?)\]/);
    const peakCount = peakMatch ? peakMatch[1].split(',').map(value => value.trim()).filter(Boolean).length : null;
    if (ui.peaks) ui.peaks.textContent = peakCount === null ? '—' : String(peakCount);

    if (observed?.ok) {
      try {
        trace = traceFromPracticeLogs(observed.output, 'javascript', source);
        if (trace) trace.source = source;
      } catch {
        trace = null;
      }
    } else {
      trace = null;
    }

    if (trace?.steps?.length) {
      if (ui.frames) ui.frames.textContent = String(trace.steps.length);
      if (ui.traceFrames) ui.traceFrames.textContent = String(trace.steps.length);
      if (ui.trace) ui.trace.disabled = false;
      if (ui.note) ui.note.textContent = `${trace.steps.length} observed frames. Scrub them in the next scene.`;
    } else {
      trace = null;
      if (ui.note) ui.note.textContent = 'The output is real, but the trace could not be read. Run once more if needed.';
    }

    if (activeIndex === sceneIndex.get('see')) {
      renderTrace();
    }
  }).catch(error => {
    if (token !== runToken) return;
    setStatus('ERROR', 'error');
    setOutput(error?.message || 'The run could not complete.');
    if (ui.note) ui.note.textContent = 'Check the code and try again.';
  }).finally(() => {
    if (token !== runToken) return;
    busy = false;
    if (ui.run) ui.run.disabled = false;
    if (activeIndex === sceneIndex.get('write')) $('#demo-run')?.focus({preventScroll: true});
  });
}

function invalidateRun() {
  if (resetting || !trace) return;
  trace = null;
  runToken++;
  destroyTrace();
  setStatus('READY');
  setOutput('Code changed. Run again to record a fresh trace.', true);
  if (ui.peaks) ui.peaks.textContent = '—';
  if (ui.frames) ui.frames.textContent = '—';
  if (ui.traceFrames) ui.traceFrames.textContent = '—';
  if (ui.trace) ui.trace.disabled = true;
  if (ui.note) ui.note.textContent = 'The trace belongs to the previous version of the source.';
}

function answerBoundary(index) {
  const option = DEMO.lesson.options[index];
  if (!option || !ui.feedback) return;
  quizAnswered = true;
  $$('.boundary-options button').forEach((button, i) => {
    const selected = i === Number(index);
    button.classList.toggle('is-correct', selected && option.correct);
    button.classList.toggle('is-wrong', selected && !option.correct);
    button.setAttribute('aria-pressed', String(selected));
  });
  ui.feedback.textContent = option.note;
  ui.feedback.classList.toggle('is-correct', option.correct);
  ui.feedback.classList.toggle('is-wrong', !option.correct);
  if (option.correct) clearTimeout(quizTimer);
}

function resetQuiz() {
  quizAnswered = false;
  $$('.boundary-options button').forEach(button => {
    button.classList.remove('is-correct', 'is-wrong');
    button.removeAttribute('aria-pressed');
  });
  if (ui.feedback) {
    ui.feedback.textContent = 'Choose an output.';
    ui.feedback.classList.remove('is-correct', 'is-wrong');
  }
}

function resetDemo() {
  pause();
  runToken++;
  busy = false;
  resetting = true;
  trace = null;
  destroyTrace();
  editor?.setValue(DEMO.code);
  resetting = false;
  resetQuiz();
  setStatus('READY');
  setOutput('Press Run to wake the loop.', true);
  if (ui.peaks) ui.peaks.textContent = '—';
  if (ui.frames) ui.frames.textContent = '—';
  if (ui.traceFrames) ui.traceFrames.textContent = '—';
  if (ui.trace) ui.trace.disabled = true;
  if (ui.run) ui.run.disabled = false;
  if (ui.note) ui.note.textContent = 'The result is a fact. The execution scene is the explanation.';
  baseElapsed = 0;
  isPlaying = false;
  showScene(0);
}

function initEditor() {
  editor = createEditor('#demo-editor', {ctrlEnter:'run',
    language: 'javascript',
    source: DEMO.code,
    value: DEMO.code,
    layers: ['language'],
    minimal: true,
    tokenize: tokenizeJavaScript,
    label: 'Phase One demo code editor',
    autoIndent: true,
    formatOnEnter: true,
    onChange: () => invalidateRun()
  });
}

function wire() {
  ui.run?.addEventListener('click', runDemo);
  ui.trace?.addEventListener('click', () => {
    if (trace) showScene(sceneIndex.get('see'));
  });
  ui.begin?.addEventListener('click', () => {
    showScene(sceneIndex.get('write'));
    play();
  });
  ui.play?.addEventListener('click', togglePlay);
  ui.reset?.addEventListener('click', resetDemo);
  ui.replay?.addEventListener('click', resetDemo);
  $('#demo-next')?.addEventListener('click', () => showScene(activeIndex + 1));
  $('#demo-prev')?.addEventListener('click', () => showScene(activeIndex - 1));
  $('#demo-cues-toggle')?.addEventListener('click', () => {
    if (ui.cues) ui.cues.hidden = !ui.cues.hidden;
  });
  $$('[data-next]').forEach(button => button.addEventListener('click', () => showScene(activeIndex + 1)));
  $$('[data-prev]').forEach(button => button.addEventListener('click', () => showScene(activeIndex - 1)));
  $$('.boundary-options button').forEach(button => {
    button.addEventListener('click', () => answerBoundary(Number(button.dataset.answer)));
  });

  document.addEventListener('keydown', event => {
    const editing = event.target.closest?.('textarea, input, select, [contenteditable="true"]');
    if (event.ctrlKey || event.metaKey) {
      if (event.key === 'Enter' && activeIndex === sceneIndex.get('write')) {
        event.preventDefault();
        runDemo();
      }
      return;
    }
    if (editing) return;
    if (event.key === 'ArrowRight' || event.key === 'PageDown') {
      event.preventDefault();
      showScene(activeIndex + 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'PageUp') {
      event.preventDefault();
      showScene(activeIndex - 1);
    } else if (event.code === 'Space') {
      event.preventDefault();
      togglePlay();
    } else if (event.key.toLowerCase() === 'r') {
      event.preventDefault();
      resetDemo();
    } else if (event.key.toLowerCase() === 'c') {
      event.preventDefault();
      if (ui.cues) ui.cues.hidden = !ui.cues.hidden;
    } else if (event.key.toLowerCase() === 'f') {
      event.preventDefault();
      if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
      else document.exitFullscreen?.();
    }
  });
}

function init() {
  if (!scenes.length) return;
  initEditor();
  wire();
  const requested = new URLSearchParams(location.search).get('scene');
  const initial = requested ? sceneIndex.get(requested) : 0;
  activeIndex = Number.isInteger(initial) ? initial : 0;
  showScene(activeIndex, {initial: true});
  clockTimer = setInterval(updateClock, 200);
  if (new URLSearchParams(location.search).get('autoplay') === '1') {
    window.setTimeout(() => {
      if (!isPlaying) play();
    }, 450);
  }
  globalThis.__codefieldDemo = {
    show: index => showScene(index),
    play,
    pause,
    reset: resetDemo,
    run: runDemo,
    getTrace: () => trace,
    getScene: () => DEMO.scenes[activeIndex].id
  };
}

init();
