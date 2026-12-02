// Mounts the shared run stage on the three code surfaces.
//
// Each surface already owns its run logic; the host script calls the returned
// stage's begin()/settle()/fail()/reset() directly. The adapter only gives that
// flow the Script Board's grammar: one stage, one Run control, a live state
// badge, elapsed time and one place for the result.

import {createRunStage, observeText} from './run-stage.js';
import {mountExecutionScene} from './execution-scene.js';
import {algorithmSignature, sampleArgs, parseRunArgs, runAlgorithm, returnedValue} from './algorithm-run.js';

const ARGS_KEY = 'codefield.algorithm.args.v1';

function chip(text) {
  const element = document.createElement('span');
  element.className = 'run-stage-chip';
  element.textContent = text;
  return element;
}

function languageName(select) {
  return select?.selectedOptions?.[0]?.textContent?.trim() || select?.value || '';
}

export function mountPlaygroundStage(options = {}) {
  const panel = document.querySelector('.output-panel');
  const output = document.querySelector('#output');
  const run = document.querySelector('#run');
  const clear = document.querySelector('#clear');
  const status = document.querySelector('#output-status');
  const note = document.querySelector('#execution-note');
  const file = document.querySelector('#file-name');
  const language = document.querySelector('#language');
  if (!panel || !output || !run || panel.querySelector('.compact-runner')) return null;

  panel.classList.remove('run-stage-host');
  panel.classList.add('compact-runner-panel');
  panel.replaceChildren();

  const runner = document.createElement('section');
  runner.className = 'compact-runner';
  runner.setAttribute('aria-label', 'Run atlas and output');

  const head = document.createElement('header');
  head.className = 'compact-runner-head';
  const titleWrap = document.createElement('div');
  titleWrap.className = 'compact-runner-title';
  const kicker = document.createElement('span');
  kicker.textContent = 'RUN ATLAS';
  const title = document.createElement('strong');
  title.textContent = file?.textContent?.trim() || 'Playground';
  titleWrap.append(kicker, title);

  const actions = document.createElement('div');
  actions.className = 'compact-runner-actions';
  const state = document.createElement('span');
  state.className = 'compact-runner-state';
  state.dataset.state = 'idle';
  state.textContent = 'IDLE';
  const methods = document.createElement('button');
  methods.type = 'button';
  methods.className = 'text-button';
  methods.textContent = 'Methods';
  methods.title = 'Browse methods for the selected or observed value';
  methods.onclick = () => options.onMethods?.();
  if (!options.onMethods) methods.hidden = true;
  const full = document.createElement('button');
  full.type = 'button';
  full.className = 'text-button';
  full.textContent = 'Full scene';
  full.onclick = () => options.onFullScene?.();
  if (!options.onFullScene) full.hidden = true;
  run.classList.add('compact-runner-run');
  actions.append(state, methods, full, run);
  head.append(titleWrap, actions);

  const tabs = document.createElement('div');
  tabs.className = 'compact-runner-tabs';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Runner view');
  const tabButtons = {};
  for (const [id, label] of [['atlas', 'Atlas'], ['output', 'Run output']]) {
    const tab = document.createElement('button');
    tab.type = 'button';
    tab.setAttribute('role', 'tab');
    tab.dataset.pane = id;
    tab.textContent = label;
    tab.setAttribute('aria-selected', String(id === 'atlas'));
    tab.onclick = () => selectPane(id);
    tabs.append(tab);
    tabButtons[id] = tab;
  }

  const atlasPane = document.createElement('div');
  atlasPane.className = 'compact-runner-pane compact-runner-atlas';
  atlasPane.dataset.pane = 'atlas';
  const sceneHost = document.createElement('div');
  sceneHost.className = 'compact-runner-scene';
  atlasPane.append(sceneHost);

  const outputPane = document.createElement('div');
  outputPane.className = 'compact-runner-pane compact-runner-output';
  outputPane.dataset.pane = 'output';
  outputPane.hidden = true;
  const outputHead = document.createElement('div');
  outputHead.className = 'compact-runner-output-head';
  const outputLabel = document.createElement('span');
  outputLabel.textContent = 'RUN OUTPUT';
  clear.classList.remove('run-stage-clear');
  outputHead.append(outputLabel, clear);
  outputPane.append(outputHead, output, note || document.createElement('p'));

  runner.append(head, tabs, atlasPane, outputPane);
  panel.append(runner);
  if (status) {
    status.hidden = true;
    runner.append(status);
  }

  const scene = mountExecutionScene(sceneHost, {
    className: 'runner-scene',
    label: 'Run atlas',
    title: 'Run atlas',
    subtitle: 'The current item and its parent stay together.',
    traceLabel: 'Run this program',
    onTrace: () => run.click()
  });

  let selected = 'atlas';
  function selectPane(id) {
    selected = id === 'output' ? 'output' : 'atlas';
    for (const [name, tab] of Object.entries(tabButtons)) {
      const active = name === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    }
    atlasPane.hidden = selected !== 'atlas';
    outputPane.hidden = selected !== 'output';
    if (selected === 'atlas') scene.refresh();
  }
  selectPane('atlas');

  let badge = null;
  if (language) {
    badge = chip(languageName(language));
    titleWrap.append(badge);
    language.addEventListener('change', () => { badge.textContent = languageName(language); });
  }

  observeText(file, text => { title.textContent = text.trim() || 'Playground'; });

  let unsubscribe = null;
  function attach() {
    unsubscribe?.();
    unsubscribe = null;
    const editor = options.getEditor?.();
    const session = editor?.model;
    if (!session) return;
    const sync = () => {
      if (session.steps.length) scene.setSteps(session.steps, session.source, session.stepIndex);
      else scene.clear(session.trace ? 'This run has no recorded steps.' : 'Run once to map this program.', session.source);
    };
    unsubscribe = session.subscribe(reason => {
      if (reason === 'step') scene.syncIndex(session.stepIndex);
      else if (reason === 'trace' || reason === 'steps' || reason === 'source') sync();
    });
    sync();
  }
  attach();

  function paint(next, text) {
    state.dataset.state = next;
    state.textContent = {idle: 'IDLE', running: 'RUNNING', pass: 'PASS', fail: 'ERROR', done: 'READY'}[next] || 'IDLE';
    if (text) state.title = text;
  }

  return {
    element: runner,
    scene,
    attach,
    begin() {
      selectPane('atlas');
      paint('running', 'Running your program');
      scene.setPending('Mapping this run…', options.getEditor?.()?.getValue?.() || '');
    },
    settle(next = 'done', text = '') { paint(next, text); },
    fail(text = 'Did not finish') { paint('fail', text); },
    reset(text = 'Ready') { paint('idle', text); scene.clear('Run once to map this program.', options.getEditor?.()?.getValue?.() || ''); },
    traceStarted() { paint('running', 'Mapping this run'); scene.setPending('Mapping this run…', options.getEditor?.()?.getValue?.() || ''); },
    traceSettled(text = 'Run mapped') { paint('done', text); scene.play({restart: true}); },
    traceFailed(text = 'Could not map this run.') { paint('done', text); scene.clear(text, options.getEditor?.()?.getValue?.() || ''); },
    clearAtlas(text = 'Run once to map this program.') { scene.clear(text, options.getEditor?.()?.getValue?.() || ''); },
    isRunning: () => state.dataset.state === 'running',
    setStatus: text => { if (text) state.title = text; },
    destroy() { unsubscribe?.(); scene.destroy(); runner.remove(); panel.classList.remove('compact-runner-panel'); }
  };
}

export function mountPracticeStage() {
  const rail = document.querySelector('.practice-result-rail');
  const workbench = document.querySelector('.workbench');
  const panelBar = workbench?.querySelector('.panel-bar');
  const results = document.querySelector('#results');
  const run = document.querySelector('#test-run');
  const status = document.querySelector('#test-status');
  const title = document.querySelector('#problem-title');
  const language = document.querySelector('#practice-language');
  if (!rail || !workbench || !panelBar || !results || !run || document.querySelector('.run-stage')) return null;

  const stage = createRunStage({
    title: title?.textContent?.trim() || 'LeetCode example',
    hint: 'Ctrl + Enter to run',
    runButton: run,
    clearLabel: 'Clear',
    onClear: () => {
      results.innerHTML = '<div class="results-empty">Run the examples to see each case, then read the diff instead of guessing.</div>';
      stage.reset('Results cleared');
    }
  });

  panelBar.after(stage.element);
  stage.view.append(results);
  const railHeading = rail.querySelector(':scope > h2');
  if (railHeading) railHeading.textContent = 'Run results';
  rail.setAttribute('aria-label', 'Run results and values');
  if (status) status.hidden = true;

  if (language) {
    const badge = chip(languageName(language));
    stage.inputs.append(badge);
    language.addEventListener('change', () => { badge.textContent = languageName(language); });
  }

  observeText(title, text => stage.setTitle(text.trim() || 'LeetCode example'));
  return stage;
}

export function mountAlgorithmStage(getAst) {
  const section = document.querySelector('main > section');
  const slot = document.querySelector('#algorithm-run');
  const outputs = document.querySelector('#outputs');
  if ((!section && !slot) || !outputs || document.querySelector('.run-stage')) return null;

  const stage = createRunStage({
    title: 'Algorithm',
    hint: 'Generated JavaScript · this browser',
    onRun: () => run(),
    clearLabel: 'Clear',
    onClear: () => {
      const ast = getAst();
      input.value = sampleArgs(ast);
      dirty = false;
      output.textContent = 'Press Run to call the algorithm with your arguments.';
      stage.reset('Ready');
    }
  });
  if (slot) slot.append(stage.element);
  else section.after(stage.element);

  let signature = algorithmSignature(getAst());
  stage.setTitle(signature ? signature.name + '(' + signature.params.join(', ') + ')' : 'Algorithm');
  stage.inputs.append(chip('JavaScript · browser'));

  const wrap = document.createElement('label');
  wrap.className = 'run-stage-input';
  wrap.append(document.createTextNode('Args'));
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'run-stage-args';
  input.spellcheck = false;
  input.setAttribute('aria-label', 'Algorithm arguments as a JSON array');
  input.title = 'A JSON array of arguments, for example [[1, 2, 3]]';
  let dirty = false;

  let stored = null;
  try { stored = JSON.parse(localStorage.getItem(ARGS_KEY) || 'null'); } catch {}
  input.value = stored && signature && stored.name === signature.name ? stored.args : sampleArgs(getAst());
  input.addEventListener('input', () => { dirty = true; });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      run();
    }
  });

  wrap.append(input);
  stage.inputs.append(wrap);

  const output = document.createElement('pre');
  output.className = 'run-stage-output';
  output.setAttribute('aria-live', 'polite');
  output.textContent = 'Press Run to call the algorithm with your arguments.';
  stage.view.append(output);

  function saveArgs(name, value) {
    try { localStorage.setItem(ARGS_KEY, JSON.stringify({name, args: value})); } catch {}
  }

  async function run() {
    if (stage.isRunning()) return;
    const ast = getAst();
    const current = algorithmSignature(ast);
    const errors = ast?.errors || [];
    if (!current || errors.length) {
      output.textContent = errors.join('\n') || 'Add a FUNCTION line before running.';
      stage.fail('Correct the pseudocode first');
      return;
    }
    if (!dirty && signature?.name !== current.name) input.value = sampleArgs(ast);
    signature = current;

    let args;
    try {
      args = parseRunArgs(input.value);
    } catch (error) {
      output.textContent = error.message;
      stage.fail(error.message);
      return;
    }

    stage.setTitle(current.name + '(' + current.params.join(', ') + ')');
    stage.begin();
    output.textContent = 'Calling ' + current.name + '(' + args.map(value => JSON.stringify(value)).join(', ') + ')…';

    const result = await runAlgorithm(ast, args, {timeout: 4000});
    output.textContent = result.text || '(no output)';
    const returned = returnedValue(result.text || '');
    if (!result.ok) {
      stage.fail(returned === null ? 'Did not finish' : 'Returned ' + returned);
      return;
    }
    stage.settle(returned === null ? 'done' : 'pass', returned === null ? 'Program finished' : 'Returned ' + returned);
    saveArgs(current.name, input.value);
  }

  stage.setArgs = args => {
    input.value = JSON.stringify(args);
    dirty = false;
    signature = algorithmSignature(getAst());
    if (signature) saveArgs(signature.name, input.value);
  };

  return stage;
}
