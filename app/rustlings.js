import { comparisonRows, comparisonStages, comparisonSummary, comparisonMissionTitles } from './content/rustlings/comparison.js';

const $ = selector => document.querySelector(selector);
const node = (tag, className, text) => {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
};
const lessonHref = id => `./learn.html?lesson=${encodeURIComponent(id)}&language=rust`;

function renderStats() {
  const host = $('#rlx-stats');
  if (!host) return;
  const { upstream, modern } = comparisonSummary;
  const stats = [
    [String(upstream.exercises), 'official exercises', 'all 94 preserved'],
    [String(upstream.runnable), 'official editor labs', '3 Clippy files shown as source'],
    [String(modern.missions), 'modern missions', `${modern.labs} labs · about ${Math.round(modern.minutes / 60)} hours`],
    [String(upstream.topics), 'topics compared', 'one row for every upstream section']
  ];
  for (const [value, label, note] of stats) {
    const item = node('div', 'rlx-stat');
    item.append(node('b', '', value), node('span', '', label), node('small', '', note));
    host.append(item);
  }
}

const state = { stage: 'all' };

function renderFilters(update) {
  const host = $('#rlx-filters');
  if (!host) return;
  const buttons = [];
  const options = [{ id: 'all', label: 'All topics' }, ...comparisonStages];
  for (const option of options) {
    const button = node('button', 'rlx-filter', option.label);
    button.type = 'button';
    button.dataset.stage = option.id;
    button.setAttribute('aria-pressed', String(option.id === 'all'));
    if (option.id === 'all') button.classList.add('is-on');
    button.onclick = () => {
      state.stage = option.id;
      for (const other of buttons) {
        const on = other.dataset.stage === state.stage;
        other.classList.toggle('is-on', on);
        other.setAttribute('aria-pressed', String(on));
      }
      update();
    };
    buttons.push(button);
    host.append(button);
  }
}

function renderTable() {
  const head = $('#rlx-table');
  const count = $('#rlx-count');
  if (!head) return;
  const search = $('#rlx-search');
  const stageLabel = new Map(comparisonStages.map(stage => [stage.id, stage.label]));
  const cards = comparisonRows.map(row => {
    const article = node('article', 'rlx-row');
    article.setAttribute('role', 'row');
    article.dataset.stage = row.stage;
    article.dataset.search = `${row.number} ${row.title} ${row.id} ${stageLabel.get(row.stage)} ${comparisonMissionTitles[row.modernLesson] || ''}`.toLowerCase();

    const topic = node('div', 'rlx-topic');
    topic.setAttribute('role', 'cell');
    topic.setAttribute('aria-label', `Official topic: ${row.title}`);
    topic.append(node('span', 'rlx-topic-num', row.number));
    const topicCopy = node('div');
    topicCopy.append(node('h3', '', row.title), node('span', 'rlx-stage-tag', stageLabel.get(row.stage) || row.stage));
    topic.append(topicCopy);

    const original = node('div', 'rlx-original-cell');
    original.setAttribute('role', 'cell');
    original.setAttribute('aria-label', `Rustlings 6.5.0: ${row.originalCount} ${row.originalCount === 1 ? 'exercise' : 'exercises'}`);
    const countLine = node('div', 'rlx-count');
    countLine.append(node('b', '', String(row.originalCount)), node('span', '', row.originalCount === 1 ? 'exercise' : 'exercises'));
    original.append(countLine);
    const originalLink = node('a', 'rlx-lesson-link', 'Open topic →');
    originalLink.href = lessonHref(row.originalLesson);
    original.append(originalLink, node('p', 'rlx-original-note', 'Original starter, upstream hint, and reference solution.'));

    const modern = node('div', 'rlx-modern-cell');
    modern.setAttribute('role', 'cell');
    modern.setAttribute('aria-label', `Rustlings Rebuilt: ${comparisonMissionTitles[row.modernLesson] || row.modernLesson}`);
    const mission = node('a', 'rlx-lesson-link', `${comparisonMissionTitles[row.modernLesson] || row.modernLesson} →`);
    mission.href = lessonHref(row.modernLesson);
    modern.append(mission);
    const adds = node('ul', 'rlx-adds');
    for (const add of row.adds) adds.append(node('li', '', add));
    modern.append(adds);

    article.append(topic, original, modern);
    return article;
  });
  head.replaceChildren(...cards);

  const update = () => {
    const active = state.stage;
    const query = (search?.value || '').trim().toLowerCase();
    let shown = 0;
    for (const card of cards) {
      const stageOk = active === 'all' || card.dataset.stage === active;
      const searchOk = !query || card.dataset.search.includes(query);
      const visible = stageOk && searchOk;
      card.hidden = !visible;
      if (visible) shown += 1;
    }
    if (count) count.textContent = `${shown} of ${comparisonRows.length} topics shown${query ? ` · “${search.value.trim()}”` : ''}.`;
    document.querySelector('.rlx-empty')?.remove();
    if (!shown && head) {
      const empty = node('p', 'rlx-empty', 'No topic matches that filter. Try a stage name or a shorter search.');
      empty.setAttribute('role', 'status');
      (head.closest('.rlx-table-frame') || head).after(empty);
    }
  };
  search?.addEventListener('input', update);
  update();
  return update;
}

function renderSyllabus() {
  const modern = $('#rlx-modern-syllabus');
  const original = $('#rlx-original-syllabus');
  if (modern) {
    const seen = new Set();
    for (const row of comparisonRows) {
      if (seen.has(row.modernLesson)) continue;
      seen.add(row.modernLesson);
      const item = node('li');
      item.append(node('b', '', String(seen.size).padStart(2, '0')), node('span', '', comparisonMissionTitles[row.modernLesson] || row.modernLesson), node('em', '', '2 labs'));
      modern.append(item);
    }
  }
  if (original) {
    for (const row of comparisonRows) {
      const item = node('li');
      item.append(node('b', '', row.number), node('span', '', row.title), node('em', '', `${row.originalCount} ex`));
      original.append(item);
    }
  }
}

renderStats();
const updateTable = renderTable();
renderFilters(updateTable);
renderSyllabus();
