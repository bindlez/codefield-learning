// The method dock lives directly beneath the compact run atlas. Methods is the
// default, lightweight explorer; Inspector is the deeper result view. Keeping
// both here means the writing column can stay wide and the old full-width
// inspector no longer interrupts the page.

export function mountMethodDock({ host, methods, inspector }) {
  if (!host || !methods || !inspector) return null;

  const dock = document.createElement('section');
  dock.className = 'method-dock';
  dock.setAttribute('aria-label', 'Methods and result inspector');

  const bar = document.createElement('div');
  bar.className = 'method-dock-bar';
  const tabs = document.createElement('nav');
  tabs.className = 'method-dock-tabs';
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Method explorer view');

  const tabButtons = {};
  for (const [id, label] of [['methods', 'Methods'], ['inspect', 'Inspector']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'method-dock-tab';
    button.dataset.pane = id;
    button.id = `method-tab-${id}`;
    button.setAttribute('aria-controls', `method-pane-${id}`);
    button.setAttribute('role', 'tab');
    button.setAttribute('aria-selected', String(id === 'methods'));
    button.textContent = label;
    tabs.append(button);
    tabButtons[id] = button;
  }
  bar.append(tabs);
  dock.append(bar);

  const body = document.createElement('div');
  body.className = 'method-dock-body';

  const methodsPane = document.createElement('div');
  methodsPane.className = 'method-dock-pane';
  methodsPane.dataset.pane = 'methods';
  methodsPane.id = 'method-pane-methods';
  methodsPane.setAttribute('role', 'tabpanel');
  methodsPane.setAttribute('aria-labelledby', 'method-tab-methods');
  methodsPane.append(methods);

  const inspectPane = document.createElement('div');
  inspectPane.className = 'method-dock-pane';
  inspectPane.dataset.pane = 'inspect';
  inspectPane.id = 'method-pane-inspect';
  inspectPane.setAttribute('role', 'tabpanel');
  inspectPane.setAttribute('aria-labelledby', 'method-tab-inspect');
  inspectPane.hidden = true;
  const empty = document.createElement('p');
  empty.className = 'method-dock-empty';
  empty.textContent = 'Run your code, then open a result to inspect its methods.';
  inspectPane.append(empty, inspector);
  body.append(methodsPane, inspectPane);
  dock.append(body);
  host.append(dock);

  let selected = 'methods';

  function syncInspector() {
    const hasResult = !inspector.hidden;
    empty.hidden = hasResult;
    tabButtons.inspect.classList.toggle('has-result', hasResult);
    tabButtons.inspect.title = hasResult ? 'Inspect the latest result' : 'No result inspected yet';
  }

  function show(name = 'methods', {scroll = false} = {}) {
    selected = name === 'inspect' ? 'inspect' : 'methods';
    for (const [id, button] of Object.entries(tabButtons)) {
      const active = id === selected;
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    }
    methodsPane.hidden = selected !== 'methods';
    inspectPane.hidden = selected !== 'inspect';
    if (selected === 'inspect') inspectPane.scrollTop = 0;
    if (scroll) dock.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return dock;
  }

  for (const button of tabs.querySelectorAll('button')) {
    button.addEventListener('click', () => show(button.dataset.pane));
    button.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      show(selected === 'methods' ? 'inspect' : 'methods');
      tabButtons[selected].focus();
    });
  }

  const observer = new MutationObserver(syncInspector);
  observer.observe(inspector, { attributes: true, attributeFilter: ['hidden'] });
  syncInspector();
  show('methods');

  return {
    element: dock,
    methods,
    inspector,
    show,
    syncInspector,
    focus() {
      tabButtons[selected].focus({ preventScroll: true });
    },
    destroy() {
      observer.disconnect();
      dock.remove();
    }
  };
}
