import {uiHistory} from './ui-history-data.js';

const $ = selector => document.querySelector(selector);
const latestSnapshot = uiHistory.snapshots.at(-1) || null;
const state = {surface: 'all', milestone: null, snapshot: latestSnapshot?.id || null};

function node(tag, className = '', text = '') {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function humanBytes(bytes) {
  const value = Number(bytes) || 0;
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(value < 10240 ? 1 : 0)} KiB`;
  return `${(value / 1024 / 1024).toFixed(1)} MiB`;
}

function dateLabel(value) {
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC'});
}

function surfaceById(id) {
  return uiHistory.surfaces.find(surface => surface.id === id) || null;
}

function renderStats() {
  const host = $('#uih-stats');
  const items = [
    [uiHistory.current.routes, 'routes'],
    [uiHistory.current.surfaces, 'surfaces'],
    [uiHistory.current.sourceFiles, 'UI source files'],
    [uiHistory.snapshots.length, 'build snapshots']
  ];
  const fragment = document.createDocumentFragment();
  for (const [value, label] of items) {
    const stat = node('div', 'uih-stat');
    stat.append(node('strong', '', String(value)), node('span', '', label));
    fragment.append(stat);
  }
  host.replaceChildren(fragment);
  $('#uih-current-date').textContent = dateLabel(uiHistory.current.capturedAt);
}

function renderFilters() {
  const host = $('#uih-filter');
  const fragment = document.createDocumentFragment();
  const options = [['all', 'All surfaces'], ...uiHistory.surfaces.map(surface => [surface.id, surface.label])];
  for (const [id, label] of options) {
    const button = node('button', '', label);
    button.type = 'button';
    button.dataset.surface = id;
    button.setAttribute('aria-pressed', String(state.surface === id));
    button.onclick = () => {
      state.surface = id;
      renderFilters();
      renderMap();
    };
    fragment.append(button);
  }
  host.replaceChildren(fragment);
}

function renderRoute(route, surface, selectedMilestone) {
  const link = node('a', 'uih-route');
  link.href = route.href;
  link.title = route.title;
  const affected = selectedMilestone?.surfaces.includes(surface.id);
  if (selectedMilestone && !affected) link.classList.add('is-dim');
  if (selectedMilestone && affected) link.classList.add('is-lit');
  const name = node('strong', '', route.label);
  link.append(name, node('span', '', route.file));
  return link;
}

function renderMap() {
  const host = $('#ui-map-grid');
  const selectedMilestone = uiHistory.milestones.find(item => item.id === state.milestone) || null;
  const visible = uiHistory.surfaces.filter(surface => state.surface === 'all' || surface.id === state.surface);
  const fragment = document.createDocumentFragment();
  for (const surface of visible) {
    const card = node('article', 'uih-surface');
    card.dataset.surface = surface.id;
    card.style.setProperty('--surface-accent', surface.accent);
    if (selectedMilestone) {
      const affected = selectedMilestone.surfaces.includes(surface.id);
      card.classList.add(affected ? 'is-lit' : 'is-dim');
    }
    const head = node('div', 'uih-surface-head');
    const titleWrap = node('div');
    titleWrap.append(
      node('h3', 'uih-surface-title', surface.label),
      node('p', 'uih-surface-kicker', surface.kicker)
    );
    head.append(node('span', 'uih-surface-dot'), titleWrap);
    const routes = node('div', 'uih-route-list');
    for (const route of surface.routes) routes.append(renderRoute(route, surface, selectedMilestone));
    card.append(head, node('p', 'uih-surface-blurb', surface.blurb), routes);
    fragment.append(card);
  }
  host.replaceChildren(fragment);
  const surfaceCount = visible.length;
  const routeCount = visible.reduce((total, surface) => total + surface.routes.length, 0);
  const status = selectedMilestone
    ? `Highlighting ${selectedMilestone.title}: ${selectedMilestone.surfaces.map(id => surfaceById(id)?.label || id).join(', ')}.`
    : `${routeCount} routes across ${surfaceCount} ${surfaceCount === 1 ? 'surface' : 'surfaces'}. Open any node to visit it.`;
  $('#uih-map-status').textContent = status;
}

function renderMilestones() {
  const host = $('#uih-milestone-list');
  const fragment = document.createDocumentFragment();
  for (const milestone of uiHistory.milestones) {
    const item = node('li', 'uih-milestone');
    if (state.milestone === milestone.id) item.classList.add('is-selected');
    const head = node('div', 'uih-milestone-head');
    head.append(
      node('span', 'uih-milestone-date', dateLabel(milestone.date)),
      node('span', 'uih-milestone-kicker', milestone.kicker)
    );
    item.append(head, node('h3', '', milestone.title), node('p', 'uih-milestone-summary', milestone.summary));
    if (milestone.highlights.length) {
      const list = node('ul', 'uih-highlights');
      for (const highlight of milestone.highlights) list.append(node('li', '', highlight));
      item.append(list);
    }
    const foot = node('div', 'uih-milestone-foot');
    for (const id of milestone.surfaces) {
      const surface = surfaceById(id);
      if (surface) foot.append(node('span', 'uih-surface-chip', surface.label));
    }
    const mapButton = node('button', 'uih-map-button', state.milestone === milestone.id ? 'Hide map highlight' : 'Show on map ↗');
    mapButton.type = 'button';
    mapButton.setAttribute('aria-pressed', String(state.milestone === milestone.id));
    mapButton.onclick = () => selectMilestone(milestone.id, true);
    foot.append(mapButton);
    item.append(foot);
    fragment.append(item);
  }
  host.replaceChildren(fragment);
  $('#uih-clear-selection').hidden = !state.milestone;
}

function selectMilestone(id, scroll = false) {
  state.milestone = state.milestone === id ? null : id;
  renderMap();
  renderMilestones();
  if (scroll && state.milestone) {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('ui-map')?.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'start'});
  }
}

function renderSnapshots() {
  const host = $('#uih-snapshot-list');
  const snapshots = [...uiHistory.snapshots].reverse();
  const maxFiles = Math.max(1, ...snapshots.map(item => Number(item.sourceFiles) || 1));
  const fragment = document.createDocumentFragment();
  for (const [index, snapshot] of snapshots.entries()) {
    const selected = state.snapshot === snapshot.id;
    const item = node('li', 'uih-snapshot' + (index === 0 ? ' is-current' : '') + (selected ? ' is-selected' : ''));
    const card = node('button', 'uih-snapshot-card');
    card.type = 'button';
    card.setAttribute('aria-pressed', String(selected));
    card.onclick = () => {
      state.snapshot = snapshot.id;
      renderSnapshots();
      renderGallery();
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      document.getElementById('ui-gallery')?.scrollIntoView({behavior: reduce ? 'auto' : 'smooth', block: 'start'});
    };
    card.append(
      node('span', 'uih-snapshot-date', dateLabel(snapshot.capturedAt) + (index === 0 ? ' · current' : '')),
      node('span', 'uih-snapshot-meta', `${snapshot.routes} routes · ${Array.isArray(snapshot.images) ? snapshot.images.length : 0} frames`)
    );
    const bar = node('div', 'uih-snapshot-bar');
    const fill = document.createElement('i');
    fill.style.width = `${Math.max(8, Math.round((Number(snapshot.sourceFiles) / maxFiles) * 100))}%`;
    bar.append(fill);
    card.append(bar, node('span', 'uih-snapshot-facts', `${snapshot.surfaces} surfaces · ${snapshot.sourceFiles} UI files · ${humanBytes(snapshot.bytes)}`));
    item.append(card);
    fragment.append(item);
  }
  host.replaceChildren(fragment);
  $('#uih-snapshot-count').textContent = String(snapshots.length);
}

function renderGallery() {
  const host = $('#uih-gallery-grid');
  const snapshot = uiHistory.snapshots.find(item => item.id === state.snapshot) || latestSnapshot;
  const images = Array.isArray(snapshot?.images) ? snapshot.images : [];
  const fragment = document.createDocumentFragment();
  if (!images.length) {
    const empty = node('div', 'uih-gallery-empty');
    empty.append(
      node('strong', '', 'Visual capture starts with the next release.'),
      node('p', '', 'Run npm run ui:capture while the local server is up, then npm run build to attach the frames to this snapshot.')
    );
    fragment.append(empty);
  } else {
    for (const image of images) {
      const figure = node('figure', 'uih-frame');
      const picture = document.createElement('img');
      picture.src = image.src;
      picture.alt = image.alt || image.label || 'Codefield surface';
      // The gallery sits below the map and timeline. Do not fetch six full-size
      // captures before the learner has scrolled to them.
      picture.loading = 'lazy';
      picture.decoding = 'async';
      picture.width = 1440;
      picture.height = 900;
      figure.append(picture, node('figcaption', '', `${image.label} · ${dateLabel(snapshot.capturedAt)}`));
      fragment.append(figure);
    }
  }
  host.replaceChildren(fragment);
  $('#uih-gallery-note').textContent = snapshot
    ? `${dateLabel(snapshot.capturedAt)} · ${images.length} captured ${images.length === 1 ? 'surface' : 'surfaces'}. Select another snapshot above to go back.`
    : 'No UI snapshot has been recorded yet.';
}

$('#uih-clear-selection').onclick = () => selectMilestone(state.milestone || '');
renderStats();
renderFilters();
renderMap();
renderMilestones();
renderSnapshots();
renderGallery();
document.documentElement.dataset.uiHistoryReady = '1';
