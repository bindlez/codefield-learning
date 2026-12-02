// Unified header and navigation.
//
// Every routed page mounts the same board-style header: brand, grouped nav,
// the app attribute inspector, and the page's own coach control when it has
// one. The Script Board itself already owns this chrome, so it only gets the
// navigation.

import {mountAppAttributes} from './app-attributes.js';

const path = location.pathname.split('/').pop() || 'index.html';

const GROUPS = [
  ['Playground', './index.html', ['index.html']],
  ['Learn', './learn.html', ['learn.html', 'learn-v2.html', 'first-problem.html', 'beginner.html']],
  ['Practice', './problems-v2.html', ['problems-v2.html', 'practice.html']],
  ['Programs', './problem-trails.html', ['problem-trails.html', 'learning-paths.html', 'skill-explorer.html']],
  ['Board', './script-board.html', ['script-board.html']],
  ['Voice', './voice.html', ['voice.html']]
];

// Only unique destinations live here. Group links above already cover the
// canonical Playground, Learn, Practice, Programs, Board, and Voice routes.
const DESTINATIONS = [
  ['Files', './projects.html'],
  ['Algorithm Studio', './algorithm.html'],
  ['Visual Studio', './visualization.html'],
  ['Ruby Trail', './ruby-trail.html'],
  ['Original challenges', './original-track.html'],
  ['Problem Maker', './problem-maker.html'],
  ['Content Pack Maker', './content-pack-maker.html'],
  ['Phase One demo', './demo.html'],
  ['Offline playground', './offline.html']
];

function link(name, href, current) {
  const item = document.createElement('a');
  item.href = href;
  item.textContent = name;
  if (current) item.setAttribute('aria-current', 'page');
  return item;
}

function buildNav() {
  const nav = document.createElement('nav');
  nav.className = 'unified-nav';
  nav.setAttribute('aria-label', 'Main navigation');
  for (const [name, href, pages] of GROUPS) {
    nav.append(link(name, href, pages.includes(path)));
  }
  const more = document.createElement('details');
  more.className = 'unified-more';
  const summary = document.createElement('summary');
  summary.textContent = 'More';
  more.append(summary);
  const menu = document.createElement('div');
  for (const [name, href] of DESTINATIONS) {
    const page = href.split('?')[0].replace('./', '');
    menu.append(link(name, href, page === path));
  }
  if (DESTINATIONS.some(([, href]) => href.replace('./', '') === path)) {
    summary.classList.add('is-current');
  }
  more.append(menu);
  nav.append(more);
  return nav;
}

function ensureBrand(header) {
  let brand = header.querySelector(':scope > a.brand')
    || header.querySelector(':scope > a[href$="index.html"]')
    || header.querySelector(':scope > a');
  if (!brand) {
    brand = document.createElement('a');
    brand.href = './index.html';
    header.prepend(brand);
  }
  brand.classList.add('brand');
  brand.setAttribute('aria-label', 'Codefield home');
  let icon = brand.querySelector('.brand-icon');
  if (!icon) {
    icon = document.createElement('span');
    icon.className = 'brand-icon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '⌘';
  }
  icon.textContent = '⌘';
  // One wordmark everywhere: no page-specific badges, casing, or stray links.
  brand.replaceChildren(icon, document.createTextNode(' codefield'));
}

function mount() {
  document.documentElement.dataset.boardUi = 'on';
  document.documentElement.dataset.page = path;
  let header = document.querySelector('body > header');
  if (!header) {
    header = document.createElement('header');
    const looseNav = document.querySelector('main > nav');
    document.body.prepend(header);
    if (looseNav) header.append(looseNav);
  }
  header.classList.add('top', 'unified-header');
  ensureBrand(header);

  const previous = header.querySelector('nav');
  const coach = header.querySelector('#coach-toggle');
  if (coach && previous?.contains(coach)) header.insertBefore(coach, previous);

  const nav = buildNav();
  if (previous) previous.replaceWith(nav);
  else header.append(nav);

  // Direct actions belong on the right, in one visual group, no matter which
  // page template supplied them.
  let actions = header.querySelector(':scope > .top-right, :scope > .studio-top-actions, :scope > .unified-actions');
  if (coach) {
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'unified-actions';
      header.append(actions);
    }
    actions.append(coach);
  }
  if (actions) actions.classList.add('unified-actions');

  // A loose page link already covered by the grouped nav is redundant in the
  // unified header; keep branded and action links as they are.
  for (const anchor of header.querySelectorAll(':scope > a')) {
    if (anchor.classList.contains('brand')) continue;
    if (!anchor.className) anchor.remove();
  }

  document.addEventListener('click', event => {
    const more = header.querySelector('.unified-more');
    if (more?.open && !more.contains(event.target)) more.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const more = header.querySelector('.unified-more');
    if (!more?.open) return;
    more.open = false;
    more.querySelector('summary')?.focus();
  });

  mountAppAttributes(header);
  const attributes = header.querySelector('.attr-toggle');
  if (attributes) {
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'unified-actions';
      header.append(actions);
    }
    actions.prepend(attributes);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount, {once: true});
} else {
  mount();
}
