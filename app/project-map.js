import { categories, cards, updated } from './delivery-board-data.js';
import { formatScore, scoreBoard, statusLabel } from './delivery-board-model.js';

const board = scoreBoard(categories, cards);
const cardById = new Map(cards.map(card => [card.id, card]));
const categoryById = new Map(board.categories.map(category => [category.id, category]));
const state = { category: '', card: '' };
const $ = selector => document.querySelector(selector);

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function action(className, text) {
  const button = node('button', className, text);
  button.type = 'button';
  return button;
}

function statusBadge(status) {
  const badge = node('span', 'status-badge');
  badge.dataset.status = status;
  const dot = node('span', 'status-dot');
  dot.dataset.status = status;
  badge.append(dot, document.createTextNode(statusLabel(status)));
  return badge;
}

function inspectorSection(title, text) {
  const section = node('section', 'inspector-section');
  section.append(node('h3', '', title), node('p', '', text));
  return section;
}

function stat(label, value, note) {
  const box = node('div', 'inspector-stat');
  box.append(node('strong', '', String(value)), node('span', '', label));
  if (note) box.append(node('span', '', note));
  return box;
}

function renderSummary() {
  $('#project-score').textContent = formatScore(board.score);
  $('#project-score-bar').style.width = `${Math.max(0, Math.min(100, board.score))}%`;
  $('#project-summary').textContent = `${board.done} of ${board.total} cards done · ${board.verify} need proof · ${board.open} open. ${board.proofDebt} impact points are still in proof debt.`;
  $('#project-updated').textContent = updated;
}

function selectCategory(id) {
  state.category = id;
  state.card = '';
  render();
}

function selectCard(id) {
  const card = cardById.get(id);
  if (!card) return;
  state.category = card.category;
  state.card = id;
  render();
}

function renderTree() {
  const tree = $('#tree');
  tree.replaceChildren();

  const root = action('tree-root');
  root.setAttribute('aria-current', String(!state.category && !state.card));
  const mark = node('span', 'tree-root-mark', '⌘');
  const copy = node('div', 'tree-root-copy');
  copy.append(
    node('strong', '', 'Codefield 1.0'),
    node('span', '', `${board.total} cards · ${board.verify} in proof`)
  );
  root.append(mark, copy, node('span', 'tree-root-score', formatScore(board.score)));
  root.onclick = () => selectCategory('');
  tree.append(root);

  tree.append(node('div', 'tree-section', 'PROJECT AREAS'));

  for (const category of board.categories) {
    const details = document.createElement('details');
    details.className = 'tree-area';
    details.style.setProperty('--area', category.color);
    details.open = state.category === category.id;

    const summary = document.createElement('summary');
    summary.className = 'tree-area-summary';
    summary.style.setProperty('--area', category.color);
    summary.append(
      node('i', 'tree-area-dot'),
      node('span', 'tree-area-name', category.label),
      node('span', 'tree-area-score', `${formatScore(category.score)}%`)
    );
    summary.onclick = () => selectCategory(category.id);
    details.append(summary);

    const list = node('div', 'tree-list');
    for (const card of category.cards) {
      const row = action('tree-card');
      row.style.setProperty('--area', category.color);
      row.setAttribute('aria-current', String(state.card === card.id));
      const dot = node('span', 'tree-dot');
      dot.dataset.status = card.status;
      row.append(dot, node('span', 'tree-card-id', card.id), node('span', 'tree-card-title', card.title));
      row.onclick = event => {
        event.stopPropagation();
        selectCard(card.id);
      };
      list.append(row);
    }
    details.append(list);
    tree.append(details);
  }

  const proofCards = cards.filter(card => card.status === 'verify');
  if (proofCards.length) {
    tree.append(node('div', 'tree-section', 'PROOF QUEUE'));
    for (const card of proofCards) {
      const row = action('tree-card');
      const category = categoryById.get(card.category);
      row.style.setProperty('--area', category?.color || '#ffd58b');
      row.setAttribute('aria-current', String(state.card === card.id));
      const dot = node('span', 'tree-dot');
      dot.dataset.status = card.status;
      row.append(dot, node('span', 'tree-card-id', card.id), node('span', 'tree-card-title', card.title));
      row.onclick = () => selectCard(card.id);
      tree.append(row);
    }
  } else {
    tree.append(node('p', 'tree-proof-empty', 'No cards are waiting for proof.'));
  }
}

function renderOverview(canvas) {
  canvas.append(
    node('h2', '', 'Project structure'),
    node('p', 'project-canvas-intro', 'Every area below comes from the live delivery board. Scores use card impact and category weight. Open an area to see its cards, or pick a card to inspect its proof and next move.')
  );

  const grid = node('div', 'area-grid');
  for (const category of board.categories) {
    const card = action('area-card');
    card.style.setProperty('--area', category.color);
    card.onclick = () => selectCategory(category.id);
    const head = node('div', 'area-card-head');
    head.append(node('i'), document.createTextNode(category.label));
    const score = node('div', 'area-card-score');
    score.append(document.createTextNode(formatScore(category.score)), node('small', '', '%'));
    const meta = node('div', 'area-card-meta', `${category.done} done · ${category.verify} verify · ${category.open} open · weight ${category.weight}`);
    const bar = node('div', 'area-card-bar');
    const fill = node('span');
    fill.style.width = `${Math.max(0, Math.min(100, category.score))}%`;
    bar.append(fill);
    card.append(head, score, meta, bar);
    grid.append(card);
  }
  canvas.append(grid);

  canvas.append(node('h3', '', 'Next moves'));
  if (!board.criticalPath.length) {
    canvas.append(node('p', 'project-empty', 'No open cards remain.'));
    return;
  }
  const list = node('div', 'next-moves');
  for (const card of board.criticalPath.slice(0, 8)) {
    const row = action('next-row');
    row.onclick = () => selectCard(card.id);
    const category = categoryById.get(card.category);
    row.style.setProperty('--area', category?.color || '#8ef0c3');
    row.append(
      node('span', 'next-row-id', card.id),
      node('span', 'next-row-title', card.title),
      statusBadge(card.status),
      node('span', 'next-row-tag', `weight ${card.weight}`)
    );
    list.append(row);
  }
  canvas.append(list);
}

function renderArea(canvas, category) {
  canvas.append(
    node('h2', '', category.label),
    node('p', 'project-canvas-intro', category.description)
  );

  const meta = node('div', 'canvas-meta');
  meta.append(
    node('span', '', `${formatScore(category.score)}% area score`),
    node('span', '', `weight ${category.weight}`),
    node('span', '', `${category.done} done · ${category.verify} verify · ${category.open} open`)
  );
  const bar = node('div', 'canvas-scorebar');
  bar.style.setProperty('--area', category.color);
  const fill = node('span');
  fill.style.width = `${Math.max(0, Math.min(100, category.score))}%`;
  bar.append(fill);
  canvas.append(meta, bar);

  canvas.append(node('h3', '', 'Cards in this area'));
  if (!category.cards.length) {
    canvas.append(node('p', 'project-empty', 'This area has no cards.'));
    return;
  }
  const list = node('div', 'card-list');
  for (const card of category.cards) {
    const row = action('card-row');
    row.style.setProperty('--area', category.color);
    row.dataset.status = card.status;
    row.setAttribute('aria-current', String(state.card === card.id));
    row.onclick = () => selectCard(card.id);
    const dot = node('span', 'status-dot');
    dot.dataset.status = card.status;
    row.append(
      dot,
      node('span', 'card-row-id', card.id),
      node('span', 'card-row-title', card.title),
      node('span', 'card-row-tag', statusLabel(card.status))
    );
    list.append(row);
  }
  canvas.append(list);
}

function renderCanvas() {
  const canvas = $('#canvas');
  canvas.replaceChildren();
  if (!state.category) {
    renderOverview(canvas);
    return;
  }
  const category = categoryById.get(state.category);
  if (!category) {
    renderOverview(canvas);
    return;
  }
  renderArea(canvas, category);
}

function addBackActions(host, categoryId = '') {
  const actions = node('div', 'inspector-actions');
  const project = action('inspector-action primary', 'Back to project');
  project.onclick = () => selectCategory('');
  actions.append(project);
  if (categoryId) {
    const area = action('inspector-action', 'Back to area');
    area.onclick = () => selectCategory(categoryId);
    actions.append(area);
  }
  const boardLink = node('a', 'inspector-action', 'Open board');
  boardLink.href = './delivery-board.html';
  actions.append(boardLink);
  host.append(actions);
}

function renderCardInspector(host, card) {
  const category = categoryById.get(card.category);
  host.append(node('p', 'inspector-id', card.id));
  host.append(node('h2', 'inspector-title', card.title));

  const sub = node('div', 'inspector-sub');
  sub.append(statusBadge(card.status), node('span', '', category?.label || card.category), node('span', '', `weight ${card.weight}`));
  if (card.release) sub.append(node('span', '', 'release blocker'));
  host.append(sub);

  host.append(inspectorSection('Proof on this tree', card.evidence || 'No proof is recorded for this card.'));
  host.append(inspectorSection('Next move', card.next && card.next !== '—' ? card.next : 'No next move is recorded.'));

  const depends = Array.isArray(card.depends) ? card.depends : [];
  if (depends.length) {
    const section = node('section', 'inspector-section');
    section.append(node('h3', '', 'Depends on'));
    const list = node('ul', 'dependency-list');
    for (const id of depends) {
      const dependency = cardById.get(id);
      const item = node('li');
      item.append(node('span', '', id), document.createTextNode(dependency ? `${dependency.title} · ${statusLabel(dependency.status)}` : 'Unknown card'));
      list.append(item);
    }
    section.append(list);
    host.append(section);
  }

  addBackActions(host, card.category);
}

function renderAreaInspector(host, category) {
  host.append(node('p', 'inspector-id', 'PROJECT AREA'));
  host.append(node('h2', 'inspector-title', category.label));
  host.append(node('p', 'project-canvas-intro', category.description));
  const stats = node('div', 'inspector-stats');
  stats.append(
    stat('done', category.done),
    stat('verify', category.verify),
    stat('open', category.open),
    stat('weight', category.weight)
  );
  host.append(stats);
  addBackActions(host);
}

function renderOverviewInspector(host) {
  host.append(node('p', 'inspector-id', 'PROJECT'));
  host.append(node('h2', 'inspector-title', 'Codefield 1.0'));
  host.append(node('p', 'project-canvas-intro', 'The project tree uses the same live data as the Delivery Board. Select an area or a card to inspect the proof that exists and the next move that is left.'));
  const stats = node('div', 'inspector-stats');
  stats.append(
    stat('cards done', board.done),
    stat('cards in verify', board.verify),
    stat('cards open', board.open),
    stat('proof debt', board.proofDebt)
  );
  host.append(stats);
  addBackActions(host);
}

function renderInspector() {
  const inspector = $('#inspector');
  inspector.replaceChildren();
  if (state.card) {
    const card = cardById.get(state.card);
    if (card) {
      renderCardInspector(inspector, card);
      return;
    }
  }
  if (state.category) {
    const category = categoryById.get(state.category);
    if (category) {
      renderAreaInspector(inspector, category);
      return;
    }
  }
  renderOverviewInspector(inspector);
}

function render() {
  renderSummary();
  renderTree();
  renderCanvas();
  renderInspector();
}

const initial = decodeURIComponent(location.hash.slice(1));
if (cardById.has(initial)) {
  selectCard(initial);
} else if (categoryById.has(initial)) {
  selectCategory(initial);
} else {
  render();
}
