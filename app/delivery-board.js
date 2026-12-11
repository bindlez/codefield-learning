import { categories, cards, updated } from './delivery-board-data.js';
import { formatScore, scoreBoard, statusLabel } from './delivery-board-model.js';

const board = scoreBoard(categories, cards);
const $ = selector => document.querySelector(selector);
const SVG_NS = 'http://www.w3.org/2000/svg';

const state = {
  status: 'all',
  category: 'all',
  query: '',
  sort: 'weight'
};

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function svgElement(tag, attributes = {}) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, String(value));
  return node;
}

function renderSummary() {
  $('#updated').textContent = updated;
  $('#pulse-score').textContent = formatScore(board.score);
  $('#score-ring').style.setProperty('--score', board.score.toFixed(2));
  $('#score-ring').setAttribute('aria-label', `Weighted completion ${formatScore(board.score)} out of 100`);
  $('#board-count').textContent = String(board.total);
  $('#pulse-summary').textContent = `${board.done} of ${board.total} cards are done. ${board.verify} more are built but still need proof, worth ${board.proofDebt} impact points. The weighted score is ${formatScore(board.score)} because impact and category weight matter, not card count.`;
  $('#stat-done').textContent = String(board.done);
  $('#stat-done-note').textContent = `of ${board.total} cards`;
  $('#stat-verify').textContent = String(board.verify);
  $('#stat-verify-note').textContent = `${board.proofDebt} impact points in verify`;
  $('#stat-left').textContent = formatScore(board.pointsLeft);
  $('#stat-open').textContent = String(board.open);
  $('#card-count').textContent = `${board.total} cards · ${board.done} done · ${board.verify} verify · ${board.open} open`;
}

function renderRadar() {
  const svg = $('#radar');
  svg.replaceChildren();
  const cx = 190;
  const cy = 168;
  const radius = 112;
  const count = board.categories.length;
  const angle = index => (Math.PI * 2 * index) / count - Math.PI / 2;
  const point = (index, value) => {
    const r = radius * (value / 100);
    return [cx + Math.cos(angle(index)) * r, cy + Math.sin(angle(index)) * r];
  };
  const polygon = values => values.map((value, index) => point(index, value).map(n => n.toFixed(1)).join(',')).join(' ');

  for (const ring of [25, 50, 75, 100]) {
    svg.append(svgElement('polygon', { points: polygon(Array(count).fill(ring)), class: 'radar-grid' }));
  }
  for (let index = 0; index < count; index += 1) {
    const [x, y] = point(index, 100);
    svg.append(svgElement('line', { x1: cx, y1: cy, x2: x.toFixed(1), y2: y.toFixed(1), class: 'radar-axis' }));
  }
  svg.append(svgElement('polygon', {
    points: polygon(board.categories.map(category => category.score)),
    class: 'radar-shape'
  }));
  board.categories.forEach((category, index) => {
    const [x, y] = point(index, category.score);
    svg.append(svgElement('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: 3.2, class: 'radar-point' }));
    const [lx, ly] = point(index, 128);
    const label = svgElement('text', {
      x: lx.toFixed(1),
      y: ly.toFixed(1),
      'text-anchor': Math.abs(lx - cx) < 8 ? 'middle' : lx > cx ? 'start' : 'end',
      'dominant-baseline': 'middle',
      class: 'radar-label'
    });
    label.textContent = category.short;
    svg.append(label);
  });
}

function renderCategories() {
  const list = $('#category-list');
  list.replaceChildren();
  for (const category of board.categories) {
    const row = element('div', 'category-row');
    row.style.setProperty('--cat-color', category.color);
    const name = element('div', 'category-name');
    name.append(element('i'), document.createTextNode(category.label));
    row.append(name, element('span', 'category-score', `${formatScore(category.score)}%`));
    const bar = element('div', 'category-bar');
    const fill = element('span');
    fill.style.width = `${category.score}%`;
    bar.append(fill);
    row.append(bar, element('div', 'category-meta', `${category.done} done · ${category.verify} verify · ${category.open} open · weight ${category.weight}`));
    list.append(row);
  }
}

function renderCriticalPath() {
  const list = $('#critical-list');
  list.replaceChildren();
  for (const card of board.criticalPath) {
    const item = element('li');
    const main = element('div', 'critical-main');
    main.append(element('strong', '', `${card.id} · ${card.title}`));
    const flags = [card.categoryLabel, statusLabel(card.status), `weight ${card.weight}`];
    if (card.release) flags.push('release blocker');
    if (card.blockedBy.length) flags.push(`blocked by ${card.blockedBy.join(', ')}`);
    main.append(element('span', '', flags.join(' · ')));
    item.append(main, element('span', 'critical-impact', `${formatScore(card.impact)} impact`));
    list.append(item);
  }
}

function renderWeights() {
  const weights = $('#weights');
  weights.replaceChildren();
  for (const category of categories) {
    const row = element('div', 'weight-row');
    row.append(element('span', '', category.label), element('strong', '', String(category.weight)));
    weights.append(row);
  }
}

function matches(card) {
  if (state.status === 'done' && card.status !== 'done') return false;
  if (state.status === 'verify' && card.status !== 'verify') return false;
  if (state.status === 'open' && (card.status === 'done' || card.status === 'verify')) return false;
  if (state.category !== 'all' && card.category !== state.category) return false;
  if (!state.query) return true;
  const haystack = `${card.id} ${card.title} ${card.evidence} ${card.next}`.toLowerCase();
  return haystack.includes(state.query);
}

function sortCards(list) {
  const statusRank = { done: 0, verify: 1, queued: 2, blocked: 3 };
  return [...list].sort((a, b) => {
    if (state.sort === 'id') return a.id.localeCompare(b.id);
    if (state.sort === 'status') return statusRank[a.status] - statusRank[b.status] || b.weight - a.weight || a.id.localeCompare(b.id);
    return b.weight - a.weight || statusRank[a.status] - statusRank[b.status] || a.id.localeCompare(b.id);
  });
}

function renderCards() {
  const list = $('#card-list');
  list.replaceChildren();
  const visible = sortCards(cards.filter(matches));
  const categoryById = new Map(categories.map(category => [category.id, category]));
  $('#card-count').textContent = visible.length === board.total
    ? `${board.total} cards · ${board.done} done · ${board.verify} verify · ${board.open} open`
    : `${visible.length} of ${board.total} cards shown · ${board.done} done · ${board.verify} verify · ${board.open} open`;
  if (!visible.length) {
    const empty = element('p', 'empty', 'No card matches this filter. Clear the search or choose another status.');
    const clear = element('button', 'button', 'Clear filters');
    clear.type = 'button';
    clear.addEventListener('click', resetFilters);
    empty.append(clear);
    list.append(empty);
    return;
  }
  for (const card of visible) {
    const details = element('details', 'delivery-card');
    const summary = element('summary');
    summary.append(
      element('span', 'card-id', card.id),
      element('span', 'card-title', card.title),
      element('span', `status-chip ${card.status}`, statusLabel(card.status)),
      element('span', 'card-weight', `W${card.weight}`)
    );
    const body = element('div', 'card-body');
    const evidence = element('p');
    evidence.append(element('strong', '', 'Evidence'), document.createTextNode(card.evidence));
    const next = element('p');
    next.append(element('strong', '', card.status === 'done' ? 'Closed' : 'Next proof'), document.createTextNode(card.next));
    const category = element('p');
    category.append(element('strong', '', 'Category'), document.createTextNode(`${categoryById.get(card.category)?.label || card.category} · weight ${card.weight}`));
    body.append(evidence, next, category);
    details.append(summary, body);
    list.append(details);
  }
}

function renderCounts() {
  const counts = {
    all: cards.length,
    done: board.done,
    verify: board.verify,
    open: board.open
  };
  for (const button of document.querySelectorAll('[data-status]')) {
    const span = button.querySelector('span');
    if (span) span.textContent = String(counts[button.dataset.status] ?? 0);
  }
}

function renderCategoryFilter() {
  const select = $('#category-filter');
  for (const category of categories) {
    const option = document.createElement('option');
    option.value = category.id;
    option.textContent = `${category.label} (${category.weight})`;
    select.append(option);
  }
}

function resetFilters() {
  state.status = 'all';
  state.category = 'all';
  state.query = '';
  state.sort = 'weight';
  for (const button of document.querySelectorAll('[data-status]')) {
    button.setAttribute('aria-pressed', String(button.dataset.status === 'all'));
  }
  $('#card-search').value = '';
  $('#category-filter').value = 'all';
  $('#card-sort').value = 'weight';
  renderCards();
}

function bind() {
  for (const button of document.querySelectorAll('[data-status]')) {
    button.addEventListener('click', () => {
      state.status = button.dataset.status;
      for (const peer of document.querySelectorAll('[data-status]')) {
        peer.setAttribute('aria-pressed', String(peer === button));
      }
      renderCards();
    });
  }
  $('#card-search').addEventListener('input', event => {
    state.query = event.target.value.trim().toLowerCase();
    renderCards();
  });
  $('#category-filter').addEventListener('change', event => {
    state.category = event.target.value;
    renderCards();
  });
  $('#card-sort').addEventListener('change', event => {
    state.sort = event.target.value;
    renderCards();
  });
}

renderSummary();
renderRadar();
renderCategories();
renderCriticalPath();
renderWeights();
renderCategoryFilter();
renderCounts();
renderCards();
bind();
