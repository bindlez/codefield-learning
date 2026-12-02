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
  ['Learn', './learn-v2.html', ['learn-v2.html', 'learn.html', 'first-problem.html', 'beginner.html', 'learning-paths.html']],
  ['Problems', './problem-trails.html?browse=1', ['problem-trails.html', 'practice.html', 'problems-v2.html']],
  ['Explore', './visualization.html', ['visualization.html', 'skill-explorer.html', 'algorithm.html', 'documentation-lab.html']],
  ['Board', './script-board.html', ['script-board.html']],
  ['Voice', './voice.html', ['voice.html']]
];

const DESTINATIONS = [
  ['Original challenges', './original-track.html'],
  ['Problem Maker', './problem-maker.html'],
  ['Programs', './problem-trails.html'],
  ['Skill paths', './learning-paths.html'],
  ['Beginner', './beginner.html'],
  ['Lessons', './learn.html'],
  ['Documentation lab', './documentation-lab.html'],
  ['Skills explorer', './skill-explorer.html'],
  ['Algorithm Studio', './algorithm.html'],
  ['Projects', './projects.html'],
  ['Script Board', './script-board.html'],
  ['Multiplayer', './practice.html#battle'],
  ['Classic practice', './practice.html']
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
    menu.append(link(name, href, false));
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
    brand.textContent = 'codefield';
    header.prepend(brand);
  }
  brand.classList.add('brand');
  if (!brand.querySelector('.brand-icon')) {
    const icon = document.createElement('span');
    icon.className = 'brand-icon';
    icon.textContent = '⌘';
    brand.prepend(icon);
    for (const child of brand.childNodes) {
      if (child.nodeType === 3) child.textContent = child.textContent.replace(/^[\s⌘]+/, ' ');
    }
  }
}

function mount() {
  document.documentElement.dataset.boardUi = 'on';
  let header = document.querySelector('body > header');
  if (!header) {
    header = document.createElement('header');
    header.className = 'top board-top';
    const looseNav = document.querySelector('main > nav');
    document.body.prepend(header);
    if (looseNav) header.append(looseNav);
  }
  ensureBrand(header);

  const previous = header.querySelector('nav');
  const coach = header.querySelector('#coach-toggle');
  if (coach && previous?.contains(coach)) header.insertBefore(coach, previous);

  const nav = buildNav();
  if (previous) previous.replaceWith(nav);
  else header.append(nav);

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
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', mount, {once: true});
} else {
  mount();
}
