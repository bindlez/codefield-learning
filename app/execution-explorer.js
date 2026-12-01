import {instrumentScalars} from './scalar-trace.js';
import {runProgram} from './languages.js';
import {instrumentRubyStructured, instrumentPracticeJavaScript} from './trace.js';
import {inferVariables} from '../src/inference.js';
import {traceCharts} from './value-charts.js';

export function executionExplorer(body, editor, state, language) {
  body.innerHTML = '<div class="replay-toolbar"><button type="button" data-run>Record execution</button></div><p role="status"></p><div data-output></div><div class="replay-controls"><button type="button" data-prev>← Previous</button><input type="range" min="0" aria-label="Execution step"><button type="button" data-next>Next →</button></div><div data-steps></div><div data-charts></div>';
  const q = selector => body.querySelector(selector);
  const slider = q('input');
  function draw() {
    const steps = state.steps || [];
    state.index = Math.max(0, Math.min(state.index || 0, steps.length - 1));
    const step = steps[state.index];
    q('[role=status]').textContent = state.message || '';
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
    title.textContent = 'Step ' + (state.index + 1) + ' of ' + steps.length + ' · line ' + step.line + ' · ' + step.event;
    const source = document.createElement('pre');
    source.textContent = (state.source.split('\n')[step.line - 1] || '').trim();
    container.append(title, source);
    for (const variable of step.variables) {
      const row = document.createElement('div');
      row.textContent = variable.name + ' = ' + variable.value;
      container.append(row);
    }
    q('[data-charts]').append(traceCharts(steps, state.index, next => {state.index = next; draw();}, state.chartPreference ||= {}));
  }
  slider.oninput = () => {state.index = Number(slider.value); draw();};
  q('[data-prev]').onclick = () => {state.index--; draw();};
  q('[data-next]').onclick = () => {state.index++; draw();};
  q('[data-run]').onclick = async () => {
    const button = q('[data-run]');
    button.disabled = true;
    q('[role=status]').textContent = 'Recording execution…';
    const source = editor.getValue();
    try {
      let code = source;
      if (language === 'javascript') code = instrumentPracticeJavaScript(source).code;
      if (language === 'ruby') code = instrumentRubyStructured(source);
      if (!['ruby','javascript'].includes(language)) code=instrumentScalars(language,source);
      const result = await runProgram(language, code);
      const steps = [], output = [];
      for (const line of (result.output || '').split('\n')) {
        const scalar = (language==='c' && line.match(/^\[step\] L(\d+) (\w+) = (-?\d+)$/)) || line.match(/^__CF_SCALAR_(\d+)_([A-Za-z_]\w*)__([\s\S]*)$/);
        if (scalar) { steps.push({line:Number(scalar[1]),event:'assignment',variables:[{name:scalar[2],value:scalar[3]}]}); continue; }
        if (language === 'ruby' && line.startsWith('__CODEFIELD_STEP__')) {
          try { steps.push(JSON.parse(line.slice('__CODEFIELD_STEP__'.length))); }
          catch { output.push(line); }
          continue;
        }
        const js = line.match(/^\[step (\d+)\] ([^:]+): (.*)$/);
        const ruby = line.match(/^\[line (\d+)\] (.*)$/);
        if (js) {
          const variables = [];
          for (const part of js[3].split(/, (?=[\w$]+ = )/)) {
            const match = part.match(/^([\w$]+) = (.*)$/);
            if (match) variables.push({name:match[1], value:match[2]});
          }
          steps.push({line:Number(js[1]),event:js[2],variables});
        } else if (ruby) {
          steps.push({line:Number(ruby[1]),event:'line',variables:[{name:'Local values',value:ruby[2]}]});
        } else if (line) output.push(line);
      }
      const inferred = [...inferVariables(source, source.length, language)];
      state.steps = steps;
      state.index = 0;
      state.source = source;
      state.output = output.join('\n');
      state.message = [result.error || '', steps.length ? 'Recorded runtime steps.' : 'No runtime steps captured.', inferred.length ? 'Inferred bindings: ' + inferred.map(([name,type]) => name + ' · ' + type).join(', ') : ''].filter(Boolean).join(' ');
    } catch (error) {
      state.message = error.message;
    } finally {
      button.disabled = false;
      if (body.isConnected) draw();
    }
  };
  draw();
}
