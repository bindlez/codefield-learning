// The Learn concept constellation.
//
// Every star is a shared idea from universal-concepts.js. Lessons light a
// star when their checkpoint is completed; the current idea gets a breathing
// halo. The map is intentionally small and fixed: it is a progress picture,
// not another curriculum model.

const SVG = 'http://www.w3.org/2000/svg';

const SHORT_LABELS = {
  welcome: 'Start',
  'reading-code': 'Read',
  'values-types': 'Values',
  'functions-scope': 'Functions',
  'arrays-loops': 'Loops',
  'objects-maps': 'Objects',
  'strings-regex': 'Text',
  'hash-maps': 'Sets',
  'two-pointers': 'Pointers',
  'sliding-window': 'Window',
  'binary-search': 'Binary',
  recursion: 'Recursion',
  'dynamic-programming': 'DP',
  'trees-graphs': 'Graphs',
  complexity: 'Growth',
  'debugging-tests': 'Tests'
};

// A loose, readable layout: a high arc and a lower arc. The path snakes
// between them so the constellation reads as one learning route.
const POSITIONS = [
  [32, 36], [100, 66], [168, 34], [236, 68], [304, 36], [372, 68], [440, 34], [518, 64],
  [518, 113], [440, 84], [372, 116], [304, 84], [236, 116], [168, 84], [100, 116], [32, 84]
];

const TAG_RULES = [
  [/binary[- ]?search|\bbinary\b/, 'binary-search'],
  [/sliding[- ]?window|\bwindow\b/, 'sliding-window'],
  [/two[- ]?pointer|pointer/, 'two-pointers'],
  [/dynamic[- ]?program|memoization|\bdp\b/, 'dynamic-programming'],
  [/recursion|recursive|call stack/, 'recursion'],
  [/tree|graph|\bnode\b|\bedge\b|queue/, 'trees-graphs'],
  [/complexity|big[- ]?o|performance/, 'complexity'],
  [/hash|dictionary|\bset\b|\bmap\b|lookup/, 'hash-maps'],
  [/string|text|regex|character|symbol/, 'strings-regex'],
  [/array|list|loop|iteration|enumerable|collection|slice/, 'arrays-loops'],
  [/function|method|block|closure|scope|lambda/, 'functions-scope'],
  [/class|object|struct|interface|module/, 'objects-maps'],
  [/test|debug|error|exception|assert/, 'debugging-tests'],
  [/number|integer|float|boolean|\btype\b|variable|\bvalue\b/, 'values-types'],
  [/print|puts|output|console/, 'values-types'],
  [/http|request|response|route|controller|rails|sinatra|browser|\bview\b/, 'reading-code'],
  [/read|syntax|statement|source|\bcode\b/, 'reading-code'],
  [/welcome|setup|install|\btool/, 'welcome']
];

function element(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

function svgElement(tag, className) {
  const item = document.createElementNS(SVG, tag);
  if (className) item.setAttribute('class', className);
  return item;
}

export function conceptKey(lesson, concepts) {
  if (!lesson) return '';
  if (lesson.concept && concepts[lesson.concept]) return lesson.concept;
  if (concepts[lesson.id]) return lesson.id;
  const text = [lesson.title, lesson.summary, ...(lesson.tags || []), ...(lesson.objectives || [])]
    .filter(Boolean).join(' ').toLowerCase();
  for (const [pattern, key] of TAG_RULES) {
    if (pattern.test(text) && concepts[key]) return key;
  }
  return '';
}

function shortLabel(key, concepts) {
  return SHORT_LABELS[key] || String(concepts[key]?.[0] || key).split(/\s+/)[0].slice(0, 11);
}

export function mountConceptConstellation(host, options = {}) {
  if (!host) return null;
  const concepts = options.concepts || {};
  const lessons = Array.isArray(options.lessons) ? options.lessons : [];
  const byId = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const keys = Object.keys(concepts);
  if (!keys.length) return null;

  const currentLesson = options.currentLesson || null;
  const currentKey = conceptKey(currentLesson, concepts) || (concepts['reading-code'] ? 'reading-code' : concepts.welcome ? 'welcome' : keys[0]);
  const completedIds = () => {
    try {
      const value = options.getCompletedIds?.();
      return value instanceof Set ? value : new Set(value || []);
    } catch {
      return new Set();
    }
  };

  host.replaceChildren();
  const root = element('section', 'learn-constellation');
  root.setAttribute('aria-label', 'Concept constellation');
  const head = element('header', 'lc-head');
  const headCopy = element('div', 'lc-head-copy');
  headCopy.append(
    element('p', 'lc-kicker', 'CONCEPT CONSTELLATION'),
    element('strong', 'lc-title', 'The map behind the lesson')
  );
  const count = element('span', 'lc-count', '0 / ' + keys.length + ' mapped');
  head.append(headCopy, count);
  const stage = element('div', 'lc-stage');
  const svg = svgElement('svg', 'lc-map');
  svg.setAttribute('viewBox', '0 0 560 146');
  svg.setAttribute('role', 'img');
  const edgeLayer = svgElement('g', 'lc-edges');
  const nodeLayer = svgElement('g', 'lc-nodes');
  svg.append(edgeLayer, nodeLayer);
  stage.append(svg);
  const currentNode = element('div', 'lc-current');
  const currentNodeLabel = element('span', undefined, 'NOW EXPLORING');
  const currentNodeName = element('strong');
  const currentNodeDetail = element('small');
  currentNode.append(currentNodeLabel, currentNodeName, currentNodeDetail);
  const note = element('p', 'lc-note', 'Finish a checkpoint to light the next idea.');
  root.append(head, stage, currentNode, note);
  host.append(root);

  const nodeByKey = new Map();
  const edgeByKey = new Map();
  const positions = new Map(keys.map((key, index) => [key, POSITIONS[index] || [40 + (index % 8) * 68, 34 + Math.floor(index / 8) * 70]]));

  const LINK_PAIRS = [
    ['values-types', 'functions-scope'],
    ['arrays-loops', 'strings-regex'],
    ['arrays-loops', 'two-pointers'],
    ['hash-maps', 'objects-maps'],
    ['two-pointers', 'sliding-window'],
    ['sliding-window', 'binary-search'],
    ['recursion', 'trees-graphs'],
    ['recursion', 'dynamic-programming'],
    ['complexity', 'debugging-tests']
  ];

  for (let index = 0; index < keys.length - 1; index += 1) {
    const from = keys[index];
    const to = keys[index + 1];
    const [x1, y1] = positions.get(from);
    const [x2, y2] = positions.get(to);
    const path = svgElement('path', 'lc-edge');
    path.setAttribute('d', `M${x1} ${y1} L${x2} ${y2}`);
    edgeLayer.append(path);
    edgeByKey.set(from + '|' + to, path);
  }
  for (const [from, to] of LINK_PAIRS) {
    if (!positions.has(from) || !positions.has(to)) continue;
    const [x1, y1] = positions.get(from);
    const [x2, y2] = positions.get(to);
    const path = svgElement('path', 'lc-edge lc-edge--cross');
    path.setAttribute('d', `M${x1} ${y1} L${x2} ${y2}`);
    edgeLayer.append(path);
    edgeByKey.set(from + '|' + to, path);
  }

  for (const key of keys) {
    const [x, y] = positions.get(key);
    const group = svgElement('g', 'lc-node is-locked');
    group.dataset.concept = key;
    const title = svgElement('title');
    title.textContent = concepts[key]?.[0] || key;
    const halo = svgElement('circle', 'lc-halo');
    halo.setAttribute('cx', String(x));
    halo.setAttribute('cy', String(y));
    halo.setAttribute('r', '10');
    const star = svgElement('circle', 'lc-star');
    star.setAttribute('cx', String(x));
    star.setAttribute('cy', String(y));
    star.setAttribute('r', '3.2');
    const label = svgElement('text', 'lc-node-label');
    label.setAttribute('x', String(x));
    label.setAttribute('y', String(y + 15));
    label.setAttribute('text-anchor', 'middle');
    label.textContent = shortLabel(key, concepts);
    group.append(title, halo, star, label);
    nodeLayer.append(group);
    nodeByKey.set(key, group);
  }

  let mastered = new Set();
  let lit = new Set();
  let initialized = false;
  let newTimer = 0;

  function update() {
    const completed = completedIds();
    const nextMastered = new Set();
    for (const id of completed) {
      const key = conceptKey(byId.get(id), concepts);
      if (key) nextMastered.add(key);
    }
    const nextLit = new Set(nextMastered);
    if (currentKey) nextLit.add(currentKey);
    const newlyLit = initialized
      ? new Set([...nextLit].filter(key => !lit.has(key)))
      : new Set();
    mastered = nextMastered;
    lit = nextLit;

    for (const key of keys) {
      const group = nodeByKey.get(key);
      const isMastered = mastered.has(key);
      const isCurrent = key === currentKey;
      group.classList.toggle('is-mastered', isMastered);
      group.classList.toggle('is-current', isCurrent);
      group.classList.toggle('is-locked', !lit.has(key));
      group.classList.toggle('is-new', newlyLit.has(key));
    }
    for (const [id, path] of edgeByKey) {
      const [from, to] = id.split('|');
      path.classList.toggle('is-lit', lit.has(from) && lit.has(to));
    }

    const current = concepts[currentKey] || null;
    currentNodeName.textContent = current?.[0] || currentLesson?.title || 'Choose a lesson';
    currentNodeDetail.textContent = current?.[1] ? String(current[1]).split('. ')[0].slice(0, 120) : (currentLesson?.summary || 'This idea will light up as you learn.');
    count.textContent = `${mastered.size} / ${keys.length} mapped`;
    const summary = `Concept constellation. ${mastered.size} of ${keys.length} ideas mapped. Current idea: ${current?.[0] || currentLesson?.title || 'none'}.`;
    root.setAttribute('aria-label', summary);
    svg.setAttribute('aria-label', summary);
    if (newlyLit.size) {
      clearTimeout(newTimer);
      newTimer = setTimeout(() => {
        for (const key of newlyLit) nodeByKey.get(key)?.classList.remove('is-new');
      }, 1000);
    }
    initialized = true;
  }

  function destroy() {
    clearTimeout(newTimer);
    host.replaceChildren();
  }

  update();
  return {element: root, update, destroy};
}
