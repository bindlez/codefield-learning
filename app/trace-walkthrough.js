// Trace Walkthrough player.
//
// Pauses on the canonical trace steps the editor already exposes. The learner
// can step, play, and edit at any beat; "Trace my edit" runs the instrumented
// source again and rebuilds the beats from the result.

import {createEditor} from './workspace-editor.js';
import {tokenizeJavaScript} from '../src/languages/javascript.js';
import {runProgram} from './languages.js';
import {traceFromPracticeLogs} from './practice-trace.js';
import {planWalkthrough, beatWindow} from './trace-walkthrough-model.js';

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function button(text, className, action) {
  const item = node('button', className, text);
  item.type = 'button';
  item.addEventListener('click', action);
  return item;
}

function stepEventLabel(beat) {
  if (beat.event === 'return') return beat.result === undefined ? 'return' : `returns ${beat.result}`;
  if (beat.event === 'condition') return beat.result === undefined ? 'conditional branch' : `condition is ${beat.result}`;
  return 'assignment';
}

export function mountTraceWalkthrough(host, {lesson, config, language = 'javascript'} = {}) {
  if (!host || !config || language !== 'javascript') return null;
  const originalCode = config.code;
  let editor = null;
  let plan = planWalkthrough(originalCode, [], {notes: config.notes});
  let index = 0;
  let timer = 0;
  let traceToken = 0;

  host.replaceChildren();
  const root = node('section', 'tw');
  root.setAttribute('aria-label', `Trace walkthrough: ${config.title}`);

  const head = node('header', 'tw-head');
  const headCopy = node('div');
  headCopy.append(node('p', 'tw-kicker', 'TRACE WALKTHROUGH'), node('h2', 'tw-title', config.title));
  const status = node('span', 'tw-status', 'Preparing the trace…');
  head.append(headCopy, status);
  const intro = node('p', 'tw-intro', config.intro);

  const player = node('div', 'tw-player');
  const narrative = node('div', 'tw-narrative');
  const controls = node('div', 'tw-controls');
  const prev = button('← Previous', 'tw-quiet', () => move(-1));
  const play = button('▶ Play', 'tw-play', () => togglePlay());
  const next = button('Next →', 'tw-quiet', () => move(1));
  const counter = node('span', 'tw-counter', '');
  controls.append(prev, play, next, counter);

  const stepTitle = node('p', 'tw-step-title', '');
  const stepNote = node('p', 'tw-step-note', '');
  const variables = node('div', 'tw-vars');
  const eventLine = node('p', 'tw-event', '');
  narrative.append(controls, stepTitle, eventLine, variables, stepNote);

  const focus = node('div', 'tw-focus');
  const focusLabel = node('p', 'tw-focus-label', 'CODE AT THIS BEAT');
  const focusPre = node('pre', 'tw-code');
  focus.append(focusLabel, focusPre);
  player.append(narrative, focus);

  const edit = document.createElement('details');
  edit.className = 'tw-edit';
  edit.open = true;
  edit.append(node('summary', undefined, 'Edit at this beat — then trace your own code'));
  const editorHost = node('div', 'tw-editor-host');
  const actions = node('div', 'tw-actions');
  const run = button('Run code', 'tw-quiet', () => runCurrent());
  const retrace = button('Trace my edit', 'tw-primary', () => traceCode(editor?.getValue() || originalCode, true));
  const restore = button('Restore the walkthrough', 'tw-quiet', () => {
    editor?.setValue(originalCode);
    traceCode(originalCode, true);
  });
  actions.append(run, retrace, restore);
  const output = node('pre', 'tw-output');
  output.hidden = true;
  edit.append(editorHost, actions, output);

  root.append(head, intro, player, edit);
  host.append(root);

  function renderFocus(beat) {
    focusPre.replaceChildren();
    for (const row of beatWindow(beat, plan.lines, 3)) {
      const line = node('span', 'tw-code-line' + (row.active ? ' is-active' : ''));
      const number = node('i', 'tw-line-number', String(row.line));
      const code = node('code', undefined, row.text || ' ');
      line.append(number, code);
      focusPre.append(line);
    }
  }

  function renderBeat() {
    const beat = plan.beats[index];
    if (!beat) {
      stepTitle.textContent = 'No beats yet';
      stepNote.textContent = 'Edit the code and choose Trace my edit.';
      return;
    }
    stepTitle.textContent = `Step ${index + 1} of ${plan.beats.length} · line ${beat.line}`;
    eventLine.textContent = stepEventLabel(beat);
    variables.replaceChildren();
    if (!beat.variables.length) {
      variables.append(node('span', 'tw-var tw-var--empty', 'No named values at this step'));
    } else {
      for (const item of beat.variables) {
        const chip = node('span', 'tw-var');
        chip.append(node('b', undefined, item.name), document.createTextNode(' = '), node('code', undefined, item.value));
        variables.append(chip);
      }
    }
    stepNote.textContent = beat.note || 'Read this line, predict what changes, then move to the next beat.';
    counter.textContent = `${index + 1} / ${plan.beats.length}`;
    prev.disabled = index === 0;
    next.disabled = index >= plan.beats.length - 1;
    play.disabled = plan.beats.length < 2;
    renderFocus(beat);
  }

  function move(delta) {
    if (!plan.beats.length) return;
    index = Math.max(0, Math.min(plan.beats.length - 1, index + delta));
    if (timer) {
      clearInterval(timer);
      timer = 0;
      play.textContent = '▶ Play';
    }
    renderBeat();
  }

  function togglePlay() {
    if (timer) {
      clearInterval(timer);
      timer = 0;
      play.textContent = '▶ Play';
      return;
    }
    if (plan.beats.length < 2) return;
    if (index >= plan.beats.length - 1) index = 0;
    play.textContent = '❚❚ Pause';
    timer = setInterval(() => {
      if (index >= plan.beats.length - 1) {
        clearInterval(timer);
        timer = 0;
        play.textContent = '↻ Replay';
        return;
      }
      index += 1;
      renderBeat();
      play.textContent = '❚❚ Pause';
    }, 2600);
  }

  async function traceCode(code, resetIndex = false) {
    const token = ++traceToken;
    clearInterval(timer);
    timer = 0;
    play.textContent = '▶ Play';
    status.textContent = 'Tracing…';
    output.hidden = true;
    let trace = null;
    let failed = '';
    try {
      const {instrumentPracticeJavaScript} = await import('./trace.js');
      const instrumented = instrumentPracticeJavaScript(code, true);
      const result = await runProgram('javascript', instrumented.code);
      if (token !== traceToken || !host.isConnected) return;
      if (result.ok) {
        trace = traceFromPracticeLogs(String(result.output || '').split(/\r?\n/), 'javascript', code);
      } else {
        failed = result.error || 'The program failed.';
      }
    } catch (error) {
      failed = error.message;
    }
    if (token !== traceToken || !host.isConnected) return;
    plan = planWalkthrough(code, trace?.steps || [], {notes: config.notes});
    index = resetIndex ? 0 : Math.min(index, Math.max(0, plan.beats.length - 1));
    status.textContent = plan.source === 'trace'
      ? `${plan.beats.length} beats from ${plan.stepCount} real trace steps`
      : failed ? `Code-only beats · ${failed}` : 'Code-only beats · no trace steps were reported';
    renderBeat();
  }

  async function runCurrent() {
    if (!editor) return;
    run.disabled = true;
    output.hidden = false;
    output.textContent = 'Running…';
    const result = await runProgram('javascript', editor.getValue());
    run.disabled = false;
    output.textContent = result.ok
      ? [result.output, result.value !== undefined && result.value !== 'undefined' ? `⇒ ${result.value}` : ''].filter(Boolean).join('\n') || '(no output)'
      : `${result.error || 'The program failed.'}${result.output ? `\n${result.output}` : ''}`;
    status.textContent = 'Your run. Trace my edit shows this version step by step.';
  }

  editor = createEditor(editorHost, {
    language: 'javascript',
    surface: 'trace-walkthrough',
    value: originalCode,
    label: `${lesson?.title || config.title} trace walkthrough editor`,
    tokenize: tokenizeJavaScript,
    autoIndent: true,
    onChange: () => {
      output.hidden = true;
      status.textContent = 'Edited — trace this version to see its values.';
    }
  });

  renderBeat();
  traceCode(originalCode);
  return {
    get plan() { return plan; },
    destroy() {
      traceToken += 1;
      clearInterval(timer);
      editor?.destroy();
      host.replaceChildren();
    }
  };
}
