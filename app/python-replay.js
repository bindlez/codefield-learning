import {runProgram} from './languages.js';
import {traceCharts} from './value-charts.js';
let recorder;

export function pythonReplay(body, editor, state) {
  body.innerHTML = '<div class="replay-toolbar"><button type="button" data-run>Visualize execution</button><label>Program input<textarea rows="2" placeholder="One line per input()"></textarea></label></div><p role="status"></p><div class="replay-controls"><button type="button" data-prev>← Previous</button><input aria-label="Execution step" type="range" min="0"><button type="button" data-next>Next →</button></div><div data-view></div>';
  const query = selector => body.querySelector(selector);
  const slider = query('input'), view = query('[data-view]');
  const input = query('textarea');
  input.value = state.inputs || '';
  input.oninput = () => { state.inputs = input.value; };
  function make(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function draw() {
    const steps = state.steps || [], index = Math.max(0, Math.min(state.index || 0, steps.length - 1));
    state.index = index;
    const step = steps[index];
    slider.max = Math.max(0, steps.length - 1);
    slider.value = index;
    query('.replay-controls').hidden = !step;
    query('[role=status]').textContent = state.message || (step && editor.getValue() !== state.source ? 'Code changed. Visualize again for an updated recording.' : '');
    view.replaceChildren();
    if (!step) {
      view.append(make('p', 'Run a recording to explore the call stack, objects, and printed output at each step.'));
      return;
    }
    const heading = make('strong', 'Step ' + (index + 1) + ' of ' + steps.length + ' · ' + step.event + ' · line ' + step.line + (step.detail ? ' · ' + step.detail : ''));
    heading.className = 'replay-heading';
    view.append(heading);
    function card(name, rows, kind) {
      const box = make('section', undefined, 'replay-card');
      box.append(make('h4', name));
      if (!rows.length) box.append(make('small', 'No values'));
      for (const [key, value] of rows) {
        const row = make('div', undefined, 'replay-row');
        row.append(make('span', key), make('code', String(value)));
        if (kind === 'objects' && step.heap[value]) {
          const button = make('button', 'View ' + value);
          button.type = 'button';
          button.onclick = () => view.querySelector('[data-object="' + CSS.escape(value) + '"]')?.scrollIntoView({block:'nearest', behavior:'smooth'});
          row.append(button);
        }
        box.append(row);
      }
      view.append(box);
      return box;
    }
    card('Current line', [['Line ' + step.line, state.source.split('\n')[step.line - 1] || '']]);
    for (const frame of step.frames) card(frame.name + ' · line ' + frame.line, Object.entries(frame.vars), 'objects');
    for (const [key, object] of Object.entries(step.heap)) {
      const box = card(key + ' · ' + object.type, Object.entries(object.fields), 'objects');
      box.dataset.object = key;
    }
    if (step.output) card('Output so far', [['', step.output]]);
    const chartSteps = steps.map(item => ({line:item.line, variables:Object.entries(item.frames[0]?.vars || {}).map(([name,value]) => ({name,value}))}));
    const charts = traceCharts(chartSteps, index, next => { state.index = next; draw(); }, state.chartPreference ||= {});
    charts.classList.add('replay-charts');
    view.append(charts);
    query('[data-prev]').disabled = index === 0;
    query('[data-next]').disabled = index === steps.length - 1;
  }
  slider.oninput = () => { state.index = Number(slider.value); draw(); };
  query('[data-prev]').onclick = () => { state.index--; draw(); };
  query('[data-next]').onclick = () => { state.index++; draw(); };
  query('[data-run]').onclick = async () => {
    const run = query('[data-run]');
    run.disabled = true;
    state.inputs = input.value;
    const source = editor.getValue();
    query('[role=status]').textContent = 'Recording Python execution…';
    try {
      recorder ||= await fetch(new URL('./python-record.py', import.meta.url)).then(response => {
        if (!response.ok) throw Error('Recorder unavailable');
        return response.text();
      }).catch(error => { recorder = null; throw error; });
      const result = await runProgram('python', recorder + '\nprint(record(' + JSON.stringify(source) + ',' + JSON.stringify(state.inputs) + '))');
      if (!result.ok) throw Error(result.error);
      Object.assign(state, JSON.parse(result.output), {source, index:0});
    } catch (error) {
      state.message = error.message;
    } finally {
      run.disabled = false;
      if (body.isConnected) draw();
    }
  };
  draw();
}
