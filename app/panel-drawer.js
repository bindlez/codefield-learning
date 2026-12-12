/**
 * Move a page's existing side panel into an accessible workspace drawer.
 *
 * The panel is moved, not cloned, so every listener and live-updating widget
 * keeps working. Desktop uses a non-modal sheet for reference-style panels so
 * the editor remains usable; phones use a true full-screen modal.
 */
export function mountPanelDrawer({
  panel,
  trigger,
  title,
  eyebrow = 'WORKSPACE',
  side = 'right',
  modal = 'auto',
  initialFocus = '',
  onOpen,
  onClose
} = {}) {
  const panelElement = typeof panel === 'string' ? document.querySelector(panel) : panel;
  const triggerElement = typeof trigger === 'string' ? document.querySelector(trigger) : trigger;
  if (!(panelElement instanceof HTMLElement) || !(triggerElement instanceof HTMLElement)) return null;

  const drawer = document.createElement('dialog');
  const panelId = panelElement.id || `workspace-panel-${Math.random().toString(36).slice(2, 9)}`;
  panelElement.id = panelId;
  drawer.className = `space-drawer space-drawer--${side}`;
  drawer.id = `${panelId}-drawer`;
  drawer.setAttribute('aria-labelledby', `${panelId}-drawer-title`);

  const shell = document.createElement('div');
  shell.className = 'space-drawer-shell';

  const head = document.createElement('header');
  head.className = 'space-drawer-head';
  const copy = document.createElement('div');
  copy.className = 'space-drawer-copy';
  const kicker = document.createElement('p');
  kicker.className = 'space-drawer-eyebrow';
  kicker.textContent = eyebrow;
  const heading = document.createElement('h2');
  heading.id = `${panelId}-drawer-title`;
  heading.textContent = title;
  copy.append(kicker, heading);

  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'space-drawer-close';
  close.setAttribute('aria-label', `Close ${title}`);
  close.textContent = '×';
  head.append(copy, close);

  const body = document.createElement('div');
  body.className = 'space-drawer-body';
  panelElement.classList.add('space-drawer-panel');
  body.append(panelElement);
  shell.append(head, body);
  drawer.append(shell);
  document.body.append(drawer);

  triggerElement.setAttribute('aria-controls', drawer.id);
  triggerElement.setAttribute('aria-expanded', 'false');
  triggerElement.classList.add('space-drawer-trigger');

  const wantsModal = () => modal === true || (modal === 'auto' && window.matchMedia('(max-width: 820px)').matches);

  const focusPanel = () => {
    const requested = initialFocus ? drawer.querySelector(initialFocus) : null;
    const first = requested || panelElement.querySelector(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
    );
    (first || close).focus({preventScroll: true});
  };

  let lastFocus = null;
  let restoreFocusOnClose = true;

  const finishClose = () => {
    if (drawer.open) return;
    triggerElement.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('space-drawer-visible');
    if (restoreFocusOnClose) {
      const target = lastFocus instanceof HTMLElement && lastFocus !== document.body && lastFocus.isConnected
        ? lastFocus
        : triggerElement;
      target.focus({preventScroll: true});
    }
    onClose?.();
  };

  const open = () => {
    if (drawer.open) return;
    lastFocus = document.activeElement;
    restoreFocusOnClose = true;
    const useModal = wantsModal();
    drawer.dataset.modal = String(useModal);
    if (useModal) drawer.showModal();
    else drawer.show();
    triggerElement.setAttribute('aria-expanded', 'true');
    document.body.classList.add('space-drawer-visible');
    queueMicrotask(focusPanel);
    requestAnimationFrame(focusPanel);
    onOpen?.();
  };

  const closeDrawer = ({restoreFocus = true} = {}) => {
    if (!drawer.open) return;
    restoreFocusOnClose = restoreFocus;
    drawer.close();
  };

  const onTriggerClick = () => open();
  triggerElement.addEventListener('click', onTriggerClick);
  close.addEventListener('click', () => closeDrawer());
  drawer.addEventListener('close', finishClose);
  drawer.addEventListener('click', event => {
    if (event.target !== drawer || !drawer.open || drawer.dataset.modal !== 'true') return;
    const rect = drawer.getBoundingClientRect();
    const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    if (!inside) closeDrawer();
  });
  const onKeydown = event => {
    if (event.key !== 'Escape' || !drawer.open) return;
    if (drawer.dataset.modal === 'true') return;
    event.preventDefault();
    closeDrawer();
  };
  document.addEventListener('keydown', onKeydown);

  return {
    element: drawer,
    panel: panelElement,
    trigger: triggerElement,
    open,
    close: closeDrawer,
    isOpen: () => drawer.open,
    isModal: () => drawer.dataset.modal === 'true',
    destroy: () => {
      closeDrawer({restoreFocus: false});
      triggerElement.removeEventListener('click', onTriggerClick);
      document.removeEventListener('keydown', onKeydown);
      drawer.remove();
      panelElement.classList.remove('space-drawer-panel');
      triggerElement.classList.remove('space-drawer-trigger');
      triggerElement.removeAttribute('aria-controls');
      triggerElement.removeAttribute('aria-expanded');
    }
  };
}
