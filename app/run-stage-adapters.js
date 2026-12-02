// Mounts the shared run stage on the three code surfaces.
//
// Each surface already owns its run logic; the host script calls the returned
// stage's begin()/settle()/fail()/reset() directly. The adapter only gives that
// flow the Script Board's grammar: one stage, one Run control, a live state
// badge, elapsed time and one place for the result.

import {createRunStage, observeText} from './run-stage.js';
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

export function mountPlaygroundStage() {
  const panel = document.querySelector('.output-panel');
  const output = document.querySelector('#output');
  const run = document.querySelector('#run');
  const clear = document.querySelector('#clear');
  const status = document.querySelector('#output-status');
  const note = document.querySelector('#execution-note');
  const file = document.querySelector('#file-name');
  const language = document.querySelector('#language');
  if (!panel || !output || !run || panel.querySelector('.run-stage')) return null;

  const bar = panel.querySelector('.panel-bar');
  const latest = bar?.querySelector('button:not(#clear)');
  const stage = createRunStage({
    title: file?.textContent?.trim() || 'Playground',
    hint: 'Ctrl + Enter to run',
    runButton: run,
    clearButton: clear
  });

  panel.classList.add('run-stage-host');
  panel.prepend(stage.element);
  stage.view.append(output);
  if (note) stage.foot.append(note);
  if (latest) stage.actions.insertBefore(latest, clear);
  if (status) {
    status.hidden = true;
    stage.element.append(status);
  }
  bar?.remove();

  let badge = null;
  if (language) {
    badge = chip(languageName(language));
    stage.inputs.append(badge);
    language.addEventListener('change', () => { badge.textContent = languageName(language); });
  }

  observeText(file, text => {
    stage.setTitle(text.trim() || 'Playground');
    if (badge) badge.textContent = languageName(language);
  });
  return stage;
}

export function mountPracticeStage() {
  const rail = document.querySelector('.practice-result-rail');
  const workbench = document.querySelector('.workbench');
  const panelBar = workbench?.querySelector('.panel-bar');
  const results = document.querySelector('#results');
  const run = document.querySelector('#test-run');
  const status = document.querySelector('#test-status');
  const title = document.querySelector('#problem-title');
  const outputPanel = document.querySelector('.practice-output-panel');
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
  if (railHeading) railHeading.textContent = 'Live trace';
  rail.setAttribute('aria-label', 'Live trace and values');
  if (outputPanel) outputPanel.hidden = true;
  if (status) status.hidden = true;

  if (language) {
    const badge = chip(languageName(language));
    stage.inputs.append(badge);
    language.addEventListener('change', () => { badge.textContent = languageName(language); });
  }

  const testsLink = [...rail.querySelectorAll('.practice-result-links button')].find(button => button.textContent === 'Tests');
  if (testsLink) {
    testsLink.onclick = () => {
      stage.element.scrollIntoView({block: 'nearest', behavior: 'smooth'});
      stage.runButton?.focus();
    };
  }

  observeText(title, text => stage.setTitle(text.trim() || 'LeetCode example'));
  return stage;
}

export function mountAlgorithmStage(getAst) {
  const section = document.querySelector('main > section');
  const outputs = document.querySelector('#outputs');
  if (!section || !outputs || document.querySelector('.run-stage')) return null;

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
  section.after(stage.element);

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

  return stage;
}
