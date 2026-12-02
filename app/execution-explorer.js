import {recordExecution} from './record-trace.js';
import {traceCharts} from './value-charts.js';

export function executionExplorer(body, editor, state, language) {
  body.innerHTML = '<div class="replay-toolbar"><button type="button" data-run>Record execution</button></div><p role="status"></p><div data-output></div><div class="replay-controls"><button type="button" data-prev>← Previous</button><input type="range" min="0" aria-label="Execution step"><button type="button" data-next>Next →</button></div><div data-steps></div><div data-charts></div>';
  const q = selector => body.querySelector(selector);
  const slider = q('input');
  function adoptModel() {
    const model = editor.model;
    if (!model) return false;
    if (state.trace === model.trace && state.steps === model.steps) {
      if (model.steps.length && state.index !== model.stepIndex) {
        state.index = model.stepIndex;
        return true;
      }
      return false;
    }
    state.trace = model.trace;
    state.steps = model.steps;
    state.index = model.stepIndex;
    state.source = editor.getValue();
    state.output = model.trace?.output || '';
    state.message = model.steps.length ? (model.trace?.error ? 'Recorded runtime steps with an error.' : 'Recorded runtime steps.') : '';
    return true;
  }
  function draw() {
    const steps = state.steps || [];
    state.index = Math.max(0, Math.min(state.index || 0, steps.length - 1));
    const step = steps[state.index];
    q('[role=status]').textContent = state.message || (step?.story || '');
    q('[data-output]').textContent = state.output ? 'Output\n' + state.output : '';
    q('[data-output]').style.whiteSpace = 'pre-wrap';
    q('.replay-controls').hidden = !step;
    q('[data-prev]').disabled = state.index === 0;
    q('[data-next]').disabled = state.index >= steps.length - 1;
    slider.max = Math.max(0, steps.length - 1);
    slider.value = state.index;
    const container = q('[data-steps]');
    container.replaceChildren();
    q('[data-charts]').replaceChildren();
    if (!step) return;
    const title = document.createElement('strong');
    title.textContent = 'Step ' + (state.index + 1) + ' of ' + steps.length + (step.line ? ' · line ' + step.line : '') + ' · ' + step.event;
    const story = document.createElement('p');
    story.textContent = step.story || '';
    const source = document.createElement('pre');
    source.textContent = step.line ? (state.source.split('\n')[step.line - 1] || '').trim() : '';
    container.append(title, story, source);
    for (const change of step.changes || []) {
      const row = document.createElement('div');
      row.textContent = change.path + ': ' + (change.before?.display ?? '—') + ' → ' + (change.after?.display ?? '—');
      container.append(row);
    }
    for (const variable of step.snapshot?.vars || step.variables || []) {
      const row = document.createElement('div');
      row.textContent = variable.name + ' = ' + (variable.display ?? variable.value);
      container.append(row);
    }
    const chartSteps = steps.map(item => ({line:item.line, variables:(item.snapshot?.vars || item.variables || []).map(variable => ({name:variable.name, value:variable.display ?? variable.value}))}));
    q('[data-charts]').append(traceCharts(chartSteps, state.index, selectStep, state.chartPreference ||= {}));
  }
  function selectStep(next) {
    const maximum = Math.max(0, state.steps.length - 1);
    state.index = Math.max(0, Math.min(maximum, Number(next) || 0));
    editor.selectTraceStep(state.index);
    draw();
  }
  slider.oninput = () => selectStep(Number(slider.value));
  q('[data-prev]').onclick = () => selectStep(state.index - 1);
  q('[data-next]').onclick = () => selectStep(state.index + 1);
  q('[data-run]').onclick = async () => {
    const button = q('[data-run]');
    button.disabled = true;
    q('[role=status]').textContent = 'Recording execution…';
    try {
      const recorded = await recordExecution(editor, language);
      editor.setTrace(recorded.trace);
      // The editor model owns the recorded trace; this panel reads it back
      // rather than keeping a second canonical copy.
      state.trace = editor.model.trace;
      state.steps = editor.model.steps;
      state.index = 0;
      editor.setTraceSteps(recorded.trace.steps, 0, next => {state.index = next; editor.selectTraceStep(next); draw();});
      state.source = recorded.source;
      state.output = recorded.output;
      state.message = [
        recorded.error || '',
        recorded.trace.steps.length ? 'Recorded runtime steps.' : 'No runtime steps captured.',
        recorded.inferred.length ? 'Inferred bindings: ' + recorded.inferred.map(([name,type]) => name + ' · ' + type).join(', ') : ''
      ].filter(Boolean).join(' ');
    } catch (error) {
      state.message = error.message;
    } finally {
      button.disabled = false;
      if (body.isConnected) draw();
    }
  };
  adoptModel();
  draw();
  // The editor model owns the recorded trace. When Atlas records a new run,
  // this panel adopts the same trace and selected step instead of keeping its
  // own stale copy.
  const offStep = editor.model?.subscribe(reason=>{
    if(reason==='trace'||reason==='steps'){
      if(adoptModel()) draw();
      return;
    }
    if(reason==='step' && state.steps?.length && editor.model.stepIndex!==state.index){
      state.index=editor.model.stepIndex;
      draw();
    }
  });
  // Insights replaces its body on every tab change. Without this teardown an
  // old panel keeps a subscription and can draw through the shared body into
  // the new tab's title while its captured slider is already detached.
  return () => offStep?.();
}
