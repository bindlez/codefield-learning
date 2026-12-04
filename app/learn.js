import {concepts} from './universal-concepts.js';
import {goVisual} from './go-visual.js';
import {languages,tokenizers,languageOptions,runProgram} from './languages.js';
import { curriculum as coreCurriculum } from './curriculum.js';
import { curriculumIndex } from './content/curriculum-index.js';
import { hasContentPack, loadTrackCurriculum } from './content/pack-loaders.js';
import { createEditor } from './workspace-editor.js';
import { tokenizeJavaScript } from '../src/languages/javascript.js';
import { sanitizeHtml } from './sanitize.js';
import { lazyCoach } from './lazy-coach.js';
import {publishBrainState} from './brain-model.js';
import { javascriptCompletion, guideFor } from './js-methods.js';
import { inferContext } from '../src/inference.js';
import { createMethodCard } from './method-card.js';
import { createNotebook } from './notebook.js';
import {runOnce} from './run-js.js';
import {recordExecution} from './record-trace.js';
import {initLibrary} from './library.js';
import {mountStudyBoard} from './learning-board.js';
import {mountRecallDeck} from './recall-deck.js';
import {RECALL_UPDATED_EVENT, buildLedgerCards, captureCheckpointOutcome, captureQuizAnswer, completedLessonIds, loadRecallState, recallCardId} from './recall-model.js';
import {mountLearningLoop} from './learning-loop.js';
import {mountTraceWalkthrough} from './trace-walkthrough.js';
import {walkthroughFor} from './trace-walkthrough-data.js';
import {mountCheckpointReplay} from './learn-checkpoint-replay.js';
import {mountConceptConstellation} from './learn-constellation.js';
import {completeWithRuntime} from './shared-completion.js';
import {lessonSolutions} from './lesson-solutions.js';
import {lessonLanguageNotes} from './lesson-language-notes.js';
import {cLessonSolutions} from './lesson-c-solutions.js';
import {cppLessonSolutions} from './lesson-cpp-solutions.js';
import {goLessonSolutions} from './lesson-go-solutions.js';
import {javaLessonSolutions} from './lesson-java-solutions.js';
import {rustLessonSolutions} from './lesson-rust-solutions.js';
import {csharpLessonSolutions} from './lesson-csharp-solutions.js';

const pathId=new URLSearchParams(location.search).get('path');
if(pathId){const back=document.createElement('a');back.href='./learning-paths.html?'+new URLSearchParams({path:pathId,language:new URLSearchParams(location.search).get('language')||'javascript'});back.textContent='← Back to problem path';back.className='offline-link';document.querySelector('.top-right')?.prepend(back);}
const progressKey = 'codefield.learn.v1';
const $ = selector => document.querySelector(selector);

const courseKey=new URLSearchParams(location.search).get('course');
const course='';
const curriculum={
  tracks:[...coreCurriculum.tracks, ...curriculumIndex.tracks],
  lessons:[...coreCurriculum.lessons, ...curriculumIndex.lessons]
};
const lessons = curriculum.lessons;
const byId = new Map(lessons.map(lesson => [lesson.id, lesson]));
const trackById = new Map(curriculum.tracks.map(track => [track.id, track]));
const recallCards = Array.isArray(curriculumIndex.cards) ? curriculumIndex.cards : [];
const ordered = curriculum.tracks.flatMap(track => track.lessonIds.map(id => byId.get(id)).filter(Boolean));

let progress = { completed: {}, drafts: {}, retrievals: {}, labs: {}, awards: {}, xp: 0, combo: 0, bestCombo: 0, lastId: '' };
try {
  const saved = JSON.parse(localStorage.getItem(progressKey) || '{}');
  progress = { ...progress, ...saved, completed: saved.completed || {}, drafts: saved.drafts || {}, retrievals: saved.retrievals || {}, labs: saved.labs || {}, awards: saved.awards || {}, xp: Number(saved.xp) || 0, combo: Number(saved.combo) || 0, bestCombo: Number(saved.bestCombo) || 0 };
} catch {}

let activeId = '';
let activeLesson = null;
let checkpointEditor = null;
let checkpointReplay = null;
let conceptConstellation = null;
let labEditors = [];
let learningLoop = null;
let recallDeck = null;
let traceWalkthrough = null;
const requestedLanguage = new URLSearchParams(location.search).get('language') || (['python','rust','go'].includes(courseKey)?courseKey:'');
let lessonLanguage = Object.hasOwn(languages,requestedLanguage) ? requestedLanguage : 'javascript';
const draftId = id => lessonLanguage === 'javascript' ? id : id + ':' + lessonLanguage + (course ? ':course' : '');
let lastCheck = '';
let focusSnippet = null;
let notebook = null;

const save = () => {
  try {
    localStorage.setItem(progressKey, JSON.stringify(progress));
  } catch {}
};

function markComplete(id, silent = false) {
  if (progress.completed[draftId(id)]) return;
  progress.completed[draftId(id)] = new Date().toISOString();
  awardXp(50, `checkpoint:${draftId(id)}`, 'Checkpoint cleared');
  save();
  renderSidebar();
  renderProgress();
  conceptConstellation?.update();
  learningLoop?.next?.refresh();
  learningLoop?.map?.refresh();
  if (!silent) toast('Checkpoint passed. Lesson marked complete.');
}

function toast(text) {
  let node = document.querySelector('.coach-toast');
  if (!node) {
    node = document.createElement('div');
    node.className = 'coach-toast';
    node.setAttribute('role', 'status');
    document.body.append(node);
  }
  node.textContent = text;
  node.classList.add('visible');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => node.classList.remove('visible'), 3200);
}

function sparkFlash(text) {
  const node = document.createElement('div');
  node.className = 'spark-flash';
  node.textContent = text;
  document.body.append(node);
  setTimeout(() => node.remove(), 1900);
}

const sparkRanks = [
  { at: 0, name: 'Curious' },
  { at: 150, name: 'Apprentice' },
  { at: 400, name: 'Operator' },
  { at: 800, name: 'Builder' },
  { at: 1400, name: 'Shipper' },
  { at: 2200, name: 'Dangerous' }
];

function rankFor(xp) {
  const value = Math.max(0, Number(xp) || 0);
  return sparkRanks.reduce((best, rank) => value >= rank.at ? rank : best, sparkRanks[0]);
}

function awardXp(points, key, label = 'Spark earned') {
  if (!key || !points) return 0;
  progress.awards ||= {};
  if (progress.awards[key]) return 0;
  const before = rankFor(progress.xp);
  progress.awards[key] = new Date().toISOString();
  progress.xp = Math.max(0, Number(progress.xp) || 0) + points;
  save();
  renderProgress();
  const after = rankFor(progress.xp);
  sparkFlash(after.name !== before.name ? `RANK UP · ${after.name}` : `+${points} ✦`);
  toast(`${label}. +${points} sparks.`);
  return points;
}

function renderProgress() {
  const done = ordered.filter(lesson => progress.completed[draftId(lesson.id)]).length;
  const percent = Math.round((done / lessons.length) * 100);
  const bar = $('#learn-progress');
  const meter = $('#learn-meter');
  if (bar) bar.style.width = `${percent}%`;
  if (meter) meter.setAttribute('aria-valuenow', String(percent));
  const modalBar = $('#learn-progress-modal');
  const modalMeter = $('#learn-meter-modal');
  if (modalBar) modalBar.style.width = `${percent}%`;
  if (modalMeter) modalMeter.setAttribute('aria-valuenow', String(percent));
  const progressLabel = $('#learn-progress-label');
  if (progressLabel) progressLabel.textContent = `${done} of ${lessons.length} lessons complete`;
  const paneLabel = $('#pane-progress-label');
  if (paneLabel) paneLabel.textContent = `${done} / ${lessons.length} lessons`;
  const trackSummary = $('#track-summary');
  if (trackSummary) trackSummary.textContent = `${lessons.length} lessons across ${curriculum.tracks.length} tracks`;
  updatePathHead();
  const xp = Math.max(0, Number(progress.xp) || 0);
  const combo = Math.max(0, Number(progress.combo) || 0);
  const loot = Object.values(progress.labs || {}).filter(lab => lab?.passed).length;
  const xpNode = $('#learn-xp');
  const comboNode = $('#learn-combo');
  const lootNode = $('#learn-loot');
  const rankNode = $('#learn-rank');
  if (xpNode) xpNode.textContent = String(xp);
  if (comboNode) comboNode.textContent = `x${combo}`;
  if (lootNode) lootNode.textContent = String(loot);
  if (rankNode) rankNode.textContent = rankFor(xp).name;
}

function updatePathHead() {
  const label = $('#path-open-label');
  if (!label) return;
  const track = activeLesson ? trackById.get(activeLesson.track) : null;
  label.textContent = track && activeLesson
    ? `${track.title} · ${ordered.indexOf(activeLesson) + 1} of ${ordered.length}`
    : 'Choose a lesson';
}

function renderSidebar() {
  const list = $('#track-list');
  if (!list) return;
  list.replaceChildren();
  for (const track of curriculum.tracks) {
    const group = document.createElement('div');
    group.className = 'track-group';
    const heading = document.createElement('h3');
    const done = track.lessonIds.filter(id => progress.completed[draftId(id)]).length;
    heading.innerHTML = `<span>${track.title}</span><em>${done}/${track.lessonIds.length}</em>`;
    group.append(heading);
    for (const id of track.lessonIds) {
      const lesson = byId.get(id);
      if (!lesson) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'lesson-link';
      button.setAttribute('aria-current', String(id === activeId));
      button.title = lesson.title;
      const dot = document.createElement('span');
      dot.className = 'lesson-dot' + (progress.completed[draftId(id)] ? ' done' : '');
      const label = document.createElement('span');
      label.textContent = lesson.title;
      const minutes = document.createElement('small');
      minutes.textContent = `${lesson.minutes}m`;
      button.append(dot, label, minutes);
      button.onclick = () => { closePathModal(); openLesson(id); };
      group.append(button);
    }
    list.append(group);
  }
  updatePathHead();
}

function retrievalNode(section, lesson, sectionIndex) {
  const card = document.createElement('section');
  card.className = 'lesson-section retrieval';

  const head = document.createElement('div');
  head.className = 'retrieval-head';
  const kicker = document.createElement('p');
  kicker.className = 'eyebrow';
  kicker.textContent = 'RETRIEVAL · CLOSE THE NOTES';
  const title = document.createElement('h4');
  title.textContent = section.title || 'Explain it before you see it';
  const prompt = document.createElement('p');
  prompt.className = 'retrieval-prompt';
  prompt.textContent = section.prompt;
  head.append(kicker, title, prompt);
  if (section.hint) {
    const hint = document.createElement('details');
    hint.className = 'retrieval-hint';
    hint.append(Object.assign(document.createElement('summary'), {textContent: 'Need a nudge?'}), Object.assign(document.createElement('p'), {textContent: section.hint}));
    head.append(hint);
  }

  const field = document.createElement('label');
  field.className = 'retrieval-field';
  field.append(Object.assign(document.createElement('span'), {textContent: 'Your answer, from memory'}));
  const answer = document.createElement('textarea');
  answer.rows = 4;
  answer.placeholder = 'Say it in your own words. A rough answer is more useful than rereading.';
  field.append(answer);
  head.append(field);
  card.append(head);

  const actions = document.createElement('div');
  actions.className = 'retrieval-actions';
  const reveal = document.createElement('button');
  reveal.type = 'button';
  reveal.className = 'pill-button';
  reveal.textContent = 'Reveal the model answer';
  const privacy = document.createElement('span');
  privacy.className = 'retrieval-privacy';
  privacy.textContent = 'Saved on this device only';
  actions.append(reveal, privacy);
  card.append(actions);

  const model = document.createElement('div');
  model.className = 'retrieval-model';
  model.hidden = true;
  model.append(Object.assign(document.createElement('strong'), {textContent: 'MODEL ANSWER'}), Object.assign(document.createElement('div'), {innerHTML: sanitizeHtml(section.answer || '')}));
  const check = document.createElement('div');
  check.className = 'retrieval-check';
  check.hidden = true;
  check.append(Object.assign(document.createElement('p'), {textContent: 'How close were you? Be honest — this is the signal that decides what to review.'}));
  const ratingRow = document.createElement('div');
  ratingRow.className = 'retrieval-ratings';
  const result = document.createElement('p');
  result.className = 'retrieval-result';
  result.setAttribute('role', 'status');
  model.append(check, result);
  card.append(model);

  const key = lesson?.id ? `${lesson.id}:${sectionIndex}` : '';
  if (key) answer.value = typeof progress.retrievals?.[key] === 'string' ? progress.retrievals[key] : '';
  let saveTimer = 0;
  answer.addEventListener('input', () => {
    if (!key) return;
    progress.retrievals[key] = answer.value;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, 250);
  });

  const ratings = [
    ['missed', 'Missed it', 'Good catch. Revisit this idea tomorrow and try again before rereading.'],
    ['almost', 'Almost', 'Close. Say the missing piece out loud, then write a one-line correction.'],
    ['solid', 'Got it', 'Solid. Come back tomorrow and answer it again without looking.']
  ];
  const buttons = ratings.map(([id, label, note]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'retrieval-rating';
    button.textContent = label;
    button.onclick = () => {
      for (const other of buttons) {
        other.disabled = true;
        other.classList.toggle('selected', other === button);
      }
      if (key) progress.retrievals[key + ':grade'] = id;
      save();
      result.textContent = note;
    };
    ratingRow.append(button);
    return button;
  });
  check.append(ratingRow);

  reveal.onclick = () => {
    model.hidden = false;
    check.hidden = false;
    reveal.disabled = true;
    reveal.textContent = 'Answer revealed';
    if (key && progress.retrievals?.[key + ':grade']) {
      const previous = ratings.find(([id]) => id === progress.retrievals[key + ':grade']);
      if (previous) result.textContent = `Last self-check: ${previous[1]}.`;
    }
  };

  return card;
}

function labNode(section, lesson, sectionIndex) {
  const card = document.createElement('section');
  card.className = 'lesson-section book-lab';
  const key = lesson?.id ? `${lesson.id}:${sectionIndex}` : '';
  const saved = key ? progress.labs?.[key] : null;

  const head = document.createElement('div');
  head.className = 'book-lab-head';
  const copy = document.createElement('div');
  copy.append(Object.assign(document.createElement('p'), {className: 'book-lab-kicker', textContent: 'BOOK LAB · EDITOR CHALLENGE'}));
  copy.append(Object.assign(document.createElement('h4'), {textContent: section.title}));
  copy.append(Object.assign(document.createElement('div'), {className: 'book-lab-task', innerHTML: sanitizeHtml(section.task)}));
  const badge = Object.assign(document.createElement('span'), {className: 'book-lab-badge', textContent: saved?.passed ? 'CLEARED' : 'RUNNABLE'});
  head.append(copy, badge);

  const editorHost = document.createElement('div');
  editorHost.className = 'book-lab-editor';
  const actions = document.createElement('div');
  actions.className = 'book-lab-actions';
  const run = Object.assign(document.createElement('button'), {type: 'button', className: 'pill-button', textContent: 'Run'});
  const check = Object.assign(document.createElement('button'), {type: 'button', className: 'pill-button check', textContent: 'Check it'});
  const reset = Object.assign(document.createElement('button'), {type: 'button', className: 'text-button', textContent: 'Reset'});
  actions.append(run, check, reset);
  const hint = document.createElement('details');
  hint.className = 'book-lab-hint';
  hint.append(Object.assign(document.createElement('summary'), {textContent: 'Need a nudge?'}), Object.assign(document.createElement('p'), {textContent: (section.hints || []).join(' · ') || 'Name the input, the transformation, and the output before writing code.'}));
  const output = document.createElement('pre');
  output.className = 'book-lab-output';
  output.textContent = saved?.passed ? 'Cleared. Edit the code and run it again if you want a different solution.' : 'Run the starter, then make it match the task.';
  const loot = document.createElement('div');
  loot.className = 'book-lab-loot';
  loot.hidden = !saved?.passed;
  loot.innerHTML = '<strong>Loot unlocked</strong>' + sanitizeHtml(section.loot);
  card.append(head, editorHost, actions, hint, output, loot);
  if (saved?.passed) card.classList.add('is-cleared');

  let saveTimer = 0;
  const editor = createEditor(editorHost, {
    language: section.language || 'ruby',
    surface: 'learn',
    value: saved?.code ?? section.starter,
    label: `${lesson?.title || 'Book'} lab`,
    tokenize: tokenizers[section.language || 'ruby'],
    autoIndent: true,
    onChange: value => {
      if (!key) return;
      progress.labs[key] = {...(progress.labs[key] || {}), code: value};
      clearTimeout(saveTimer);
      saveTimer = setTimeout(save, 250);
    }
  });
  labEditors.push(editor);

  const pass = () => {
    if (!key) return;
    progress.labs[key] = {...(progress.labs[key] || {}), code: editor.getValue(), passed: true, passedAt: new Date().toISOString()};
    card.classList.add('is-cleared');
    badge.textContent = 'CLEARED';
    loot.hidden = false;
    output.className = 'book-lab-output is-pass';
    output.textContent = 'Cleared. Loot unlocked below.';
    awardXp(25, `lab:${key}`, 'Book Lab cleared');
  };
  run.onclick = async () => {
    run.disabled = true;
    output.className = 'book-lab-output';
    output.textContent = 'Running…';
    const result = await runProgram(section.language || 'ruby', editor.getValue());
    output.textContent = result.ok ? (result.output || '(no output)') : `${result.error || 'The lab failed.'}${result.output ? `\n${result.output}` : ''}`;
    output.classList.add(result.ok ? 'is-pass' : 'is-fail');
    run.disabled = false;
  };
  check.onclick = async () => {
    check.disabled = true;
    output.className = 'book-lab-output';
    output.textContent = 'Checking…';
    const result = await runProgram(section.language || 'ruby', editor.getValue());
    if (!result.ok) {
      output.textContent = `${result.error || 'The lab failed.'}${result.output ? `\n${result.output}` : ''}`;
      output.classList.add('is-fail');
      toast('Not yet. Read the first failing line, then try one smaller change.');
    } else if ((result.output || '').trim() === section.expected.trim()) {
      pass();
    } else {
      output.textContent = `Expected:\n${section.expected}\n\nGot:\n${result.output || '(no output)'}`;
      output.classList.add('is-fail');
      toast('Close. Compare the expected and actual output line by line.');
    }
    check.disabled = false;
  };
  reset.onclick = () => {
    editor.setValue(section.starter);
    if (key) progress.labs[key] = {...(progress.labs[key] || {}), code: section.starter};
    output.className = 'book-lab-output';
    output.textContent = 'Starter restored. Make one change and run it.';
    save();
  };
  return card;
}

function sectionNode(section, lesson = null, sectionIndex = -1) {
  if (section.type === 'lab') return labNode(section, lesson, sectionIndex);
  if (section.type === 'retrieval') return retrievalNode(section, lesson, sectionIndex);
  if (section.type === 'prose') {
    const node = document.createElement('section');
    node.className = 'lesson-section lesson-prose';
    node.innerHTML = sanitizeHtml(section.html);
    return node;
  }
  if (section.type === 'callout') {
    const node = document.createElement('aside');
    node.className = `lesson-section lesson-callout lesson-callout--${section.tone || 'tip'}`;
    if (section.title) {
      const title = document.createElement('strong');
      title.textContent = section.title;
      node.append(title);
    }
    const body = document.createElement('div');
    body.innerHTML = sanitizeHtml(section.html);
    node.append(body);
    return node;
  }
  if (section.type === 'code') {
    const figure = document.createElement('figure');
    figure.className = 'lesson-section snippet';
    const bar = document.createElement('div');
    bar.className = 'snippet-bar';
    const label = document.createElement('strong');
    label.textContent = section.label || languages[section.language || course || 'javascript'] || 'Code';
    const run = document.createElement('button');
    run.type = 'button';
    run.className = 'pill-button';
    run.textContent = 'Run';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.className = 'text-button';
    copy.textContent = 'Copy';
    copy.onclick = async () => {
      try {
        await navigator.clipboard.writeText(section.code);
        copy.textContent = 'Copied';
        setTimeout(() => { copy.textContent = 'Copy'; }, 1400);
      } catch {}
    };
    const ask = document.createElement('button');
    ask.type = 'button';
    ask.className = 'text-button';
    ask.textContent = 'Ask coach';
    ask.onclick = () => {
      focusSnippet = section.code;
      coach.open();
      coach.ask('Explain this example in plain language, then ask me one question about it.');
    };
    const openButton = document.createElement('button');
    openButton.type = 'button';
    openButton.className = 'text-button';
    openButton.textContent = 'Open in editor';
    openButton.onclick = () => {
      notebook?.open(section.code, `${activeLesson?.title || 'Lesson'} · ${section.caption || 'example'}`, section.language || course || 'javascript');
    };
    const readOnly = document.createElement('span');
    readOnly.className = 'lesson-language-note';
    readOnly.textContent = 'Read only';
    if (section.runnable === false) bar.append(label, ask, copy, readOnly);
    else bar.append(label, openButton, ask, copy, run);
    const pre = document.createElement('pre');
    const code = document.createElement('code');
    code.textContent = section.code;
    pre.append(code);
    const caption = document.createElement('figcaption');
    caption.className = 'snippet-caption';
    caption.textContent = section.caption || '';
    if (!section.caption) caption.hidden = true;
    const output = document.createElement('div');
    output.className = 'snippet-output';
    output.setAttribute('role', 'status');
    figure.append(bar, pre, caption, output);
    run.onclick = async () => {
      run.disabled = true;
      output.textContent = 'Running…';
      output.classList.remove('error');
      const result = await runProgram(section.language || course || 'javascript',section.code);
      output.textContent = result.ok
        ? [result.output, result.value && result.value !== 'undefined' ? `⇒ ${result.value}` : ''].filter(Boolean).join('\n') || '(no output)'
        : `${result.error || 'The snippet failed.'}${result.output ? `\n${result.output}` : ''}`;
      output.classList.toggle('error', !result.ok);
      run.disabled = false;
    };
    return figure;
  }
  if (section.type === 'quiz') {
    const card = document.createElement('section');
    card.className = 'lesson-section quiz';
    const title = document.createElement('h4');
    title.textContent = section.question;
    const options = document.createElement('div');
    options.className = 'quiz-options';
    const explain = document.createElement('p');
    explain.className = 'quiz-explain';
    explain.hidden = true;
    explain.textContent = section.explain || '';
    const buttons = (section.options || []).map((option, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'quiz-option';
      const letter = document.createElement('b');
      letter.textContent = String.fromCharCode(65 + index);
      const text = document.createElement('span');
      text.textContent = option;
      button.append(letter, text);
      button.onclick = () => {
        for (const [position, other] of buttons.entries()) {
          other.disabled = true;
          if (position === section.answer) other.classList.add('correct');
          else if (position === index) other.classList.add('wrong');
        }
        explain.hidden = false;
        explain.textContent = `${index === section.answer ? 'Correct. ' : `Not quite — the answer is ${String.fromCharCode(65 + section.answer)}. `}${section.explain || ''}`;
        if (lesson && sectionIndex >= 0) {
          let storage = null;
          try { storage = window.localStorage; } catch {}
          const cardId = recallCardId(lesson.id, sectionIndex);
          const captured = captureQuizAnswer(storage, cardId, index, index === section.answer);
          if (index === section.answer) {
            progress.combo = Math.max(0, Number(progress.combo) || 0) + 1;
            progress.bestCombo = Math.max(Number(progress.bestCombo) || 0, progress.combo);
            awardXp(5 + Math.min(progress.combo, 5) * 2, `quiz:${cardId}`, `Combo x${progress.combo}`);
          } else {
            progress.combo = 0;
            save();
            renderProgress();
          }
          if (captured?.saved && !card.querySelector('.quiz-recall-note')) {
            card.append(Object.assign(document.createElement('p'), {className: 'quiz-recall-note', textContent: 'Saved to your recall deck.'}));
          }
          if (captured?.saved) window.dispatchEvent(new Event(RECALL_UPDATED_EVENT));
        }
      };
      return button;
    });
    options.append(...buttons);
    card.append(title, options, explain);
    return card;
  }
  return null;
}

function comparison(expect, output) {
  const text = String(output || '');
  if (expect.kind === 'output') return text.trim() === String(expect.value).trim();
  if (expect.kind === 'contains') return (expect.values || []).every(value => text.includes(value));
  if (expect.kind === 'regex') {
    try {
      return new RegExp(expect.pattern, expect.flags || '').test(text);
    } catch {
      return false;
    }
  }
  return null;
}

function expectationText(expect) {
  if (expect.kind === 'output') return `Expected output:\n${expect.value}`;
  if (expect.kind === 'contains') return `Output should include: ${(expect.values || []).join(' · ')}`;
  if (expect.kind === 'regex') return `Output should match /${expect.pattern}/${expect.flags || ''}`;
  return 'This checkpoint is reviewed by you, or by the coach.';
}

function practiceNode(lesson) {
  if (!lesson.problem) return null;
  const card = document.createElement('section');
  card.className = 'lesson-section lesson-callout lesson-callout--tip';
  const eyebrow = document.createElement('p');
  eyebrow.className = 'eyebrow';
  eyebrow.textContent = 'APPLY IT';
  const title = document.createElement('h3');
  title.textContent = 'Take the idea for a run';
  const text = document.createElement('p');
  text.textContent = 'Open the matching challenge in the problem workspace. The judge runs the same language as this lesson.';
  const link = document.createElement('a');
  link.className = 'pill-button';
  link.textContent = 'Open the challenge →';
  link.href = 'problems-v2.html?' + new URLSearchParams({ p: lesson.problem, mode: 'problem', language: lesson.language || lessonLanguage });
  card.append(eyebrow, title, text, link);
  return card;
}

function browserStorage() {
  try { return window.localStorage; } catch { return null; }
}

function practiceAttempts() {
  try {
    return JSON.parse(localStorage.getItem('codefield.practice.v1') || '{}').attempts || {};
  } catch {
    return {};
  }
}

function masteryStages() {
  const attempts = practiceAttempts();
  const cards = recallCards;
  return curriculum.tracks.flatMap(track => {
    const problemSlugs = track.lessonIds.map(id => byId.get(id)?.problem).filter(Boolean);
    const stages = Array.isArray(track.stages) && track.stages.length
      ? track.stages
      : [{ title: track.title, lessonIds: track.lessonIds, problemSlugs }];
    return stages.map((stage, index) => {
      const lessonIds = stage.lessonIds || [];
      const firstLesson = lessonIds[0];
      return {
        id: `${track.id}::${index}`,
        title: stage.title || track.title,
        lessonIds,
        problemSlugs: Array.isArray(stage.problemSlugs) && stage.problemSlugs.length
          ? stage.problemSlugs
          : lessonIds.map(id => byId.get(id)?.problem).filter(Boolean),
        href: firstLesson ? `./learn.html?${new URLSearchParams({lesson: firstLesson, language: track.language || lessonLanguage})}` : '',
        attempts,
        cards
      };
    });
  });
}

function learnLoopOptions(lesson) {
  const state = loadRecallState(browserStorage());
  const cards = [...recallCards, ...buildLedgerCards(state)];
  const completed = completedLessonIds(progress);
  const nextProblemLesson = ordered.find(item => item.problem && !completed.has(item.id));
  return {
    state,
    cards,
    lessons: ordered,
    completedIds: completed,
    currentLessonId: lesson.id,
    path: nextProblemLesson ? {
      title: 'Learn',
      nextProblem: {
        slug: nextProblemLesson.problem,
        title: nextProblemLesson.problem.replaceAll('-', ' '),
        stage: nextProblemLesson.title,
        difficulty: nextProblemLesson.level
      }
    } : null,
    attempts: practiceAttempts(),
    language: lessonLanguage,
    hrefs: {recall: './learn.html?recall=1', learn: './learn.html', practice: './problems-v2.html', bug: './bug-hunt.html'}
  };
}

function renderLesson() {
  const lesson = activeLesson;
  const main = $('#lesson-main');
  const workbench = $('#workbench-body');
  if (checkpointEditor) checkpointEditor.destroy();
  checkpointEditor = null;
  checkpointReplay?.destroy();
  checkpointReplay = null;
  conceptConstellation?.destroy();
  conceptConstellation = null;
  for (const editor of labEditors) editor.destroy();
  labEditors = [];
  learningLoop?.destroy();
  learningLoop = null;
  recallDeck = null;
  traceWalkthrough?.destroy();
  traceWalkthrough = null;
  main.replaceChildren();
  if (workbench) workbench.replaceChildren();
  if (!lesson) return;
  document.title = `${lesson.title} — Codefield`;

  const top = document.createElement('div');
  top.className = 'lesson-top';
  const track = trackById.get(lesson.track);
  const crumb = document.createElement('span');
  crumb.className = 'crumb';
  crumb.textContent = `${track?.title || 'Lesson'} / Lesson ${ordered.indexOf(lesson) + 1} of ${ordered.length}`;
  const level = document.createElement('span');
  level.className = `chip chip--${lesson.level === 'beginner' ? 'easy' : lesson.level === 'advanced' ? 'hard' : 'medium'}`;
  level.textContent = lesson.level;
  const minutes = document.createElement('span');
  minutes.className = 'chip chip--muted';
  minutes.textContent = `${lesson.minutes} min`;
  top.append(crumb, level, minutes);
  if (progress.completed[draftId(lesson.id)]) {
    const done = document.createElement('span');
    done.className = 'chip chip--easy';
    done.textContent = '✓ complete';
    top.append(done);
  }

  const title = document.createElement('h1');
  title.textContent = lesson.title;
  const summary = document.createElement('p');
  summary.className = 'lesson-summary';
  summary.textContent = lesson.summary;

  const objectives = document.createElement('ul');
  objectives.className = 'objectives';
  for (const objective of lesson.objectives || []) {
    const item = document.createElement('li');
    item.textContent = objective;
    objectives.append(item);
  }
  const languageBar=document.createElement('label');languageBar.className='lesson-language-switch';languageBar.textContent='Working language ';
  const languagePicker=document.createElement('select');languagePicker.setAttribute('aria-label','Lesson language');languageOptions(languagePicker,lessonLanguage);
  if(track?.language && Object.hasOwn(languages,track.language)){languagePicker.value=track.language;languagePicker.disabled=true;languageBar.title='This path runs in '+languages[track.language]+'.';}
  languagePicker.onchange=()=>{saveDraft();lessonLanguage=languagePicker.value;const url=new URL(location.href);url.searchParams.set('language',lessonLanguage);url.searchParams.delete('course');history.replaceState(null,'',url);renderSidebar();renderProgress();renderLesson();};
  languageBar.append(languagePicker);main.append(top, title, summary,languageBar, objectives);

  const constellationHost = document.createElement('div');
  constellationHost.className = 'lesson-constellation-host';
  main.append(constellationHost);
  conceptConstellation = mountConceptConstellation(constellationHost, {
    concepts,
    lessons,
    currentLesson: lesson,
    getCompletedIds: () => completedLessonIds(progress)
  });

  // The Script Board's drag-and-drop formula, applied to the lesson at hand.
  // Core lessons and SDK-authored tutorials share the board, but keep separate
  // persisted rituals so switching surfaces never overwrites a learner's plan.
  const recallHost = document.createElement('div');
  recallHost.className = 'lesson-recall-deck';
  const lessonIndex = ordered.indexOf(lesson);
  const nextLesson = ordered[lessonIndex + 1];
  const nextRecall = nextLesson ? {
    href: './learn.html?' + new URLSearchParams({lesson: nextLesson.id, language: lessonLanguage}),
    label: `Next: ${nextLesson.title}`
  } : null;
  recallDeck = mountRecallDeck(recallHost, {
    lessons,
    cards: recallCards,
    tracks: curriculum.tracks,
    scope: 'completed',
    completedIds: completedLessonIds(progress),
    priorityLessonId: lesson.id,
    language: lessonLanguage,
    contextLabel: 'your lessons',
    next: nextRecall
  });
  main.append(recallHost);

  const loopHost = document.createElement('div');
  loopHost.className = 'lesson-learning-loop';
  learningLoop = mountLearningLoop(loopHost, {
    next: () => learnLoopOptions(lesson),
    map: () => ({stages: masteryStages(), state: loadRecallState(browserStorage())})
  });
  main.append(loopHost);

  const recallRequested = new URLSearchParams(location.search).get('recall') === '1';
  if (recallRequested) {
    requestAnimationFrame(() => {
      recallDeck?.start();
      const url = new URL(location.href);
      url.searchParams.delete('recall');
      history.replaceState(null, '', url);
    });
  }

  const studyHost=document.createElement('div');
  studyHost.className='lesson-study-board';
  const tutorial=Boolean(track?.language);
  mountStudyBoard(studyHost,{
    key:(tutorial?'tutorial:':'lesson:')+lesson.id+':'+lessonLanguage,
    surface:tutorial?'tutorial':'lesson',
    context:{
      title:lesson.title,
      kind:tutorial?'Tutorial':'Lesson',
      track:track?.title||'Learning path',
      language:languages[lessonLanguage]||lessonLanguage,
      objective:lesson.objectives?.[0]||lesson.summary,
      actionHref:'#checkpoint-editor',
      actionLabel:'Jump to the checkpoint'
    }
  });
  main.append(studyHost);

  const concept=concepts[lesson.id];
  if(concept){
    const panel=document.createElement('section');panel.className='universal-concept';
    const heading=document.createElement('h2');heading.textContent=concept[0];
    const explanation=document.createElement('p');explanation.textContent=concept[1];
    const exercise=document.createElement('p');exercise.textContent=concept[2];
    panel.append(heading,explanation,exercise);main.append(panel);
  }
  const visual=lessonLanguage==='go' && goVisual(lesson.id);
  if(visual)main.append(visual);
  const walkthrough=document.createElement('details');walkthrough.className='lesson-walkthrough';
  const walkthroughTitle=document.createElement('summary');walkthroughTitle.textContent='Worked examples and quiz · ' + (languages[lesson.language] || 'Code');walkthrough.append(walkthroughTitle);
  for (const [sectionIndex, section] of (lesson.sections || []).entries()) {
    const node=sectionNode(section, lesson, sectionIndex);if(node)walkthrough.append(node);
  }
  if(lessonLanguage!=='javascript'){
    const nativeSolutions={go:goLessonSolutions,c:cLessonSolutions,cpp:cppLessonSolutions,rust:rustLessonSolutions,csharp:csharpLessonSolutions,java:javaLessonSolutions};
    const code=nativeSolutions[lessonLanguage]?.[lesson.id] || lessonSolutions[lesson.id]?.[lessonLanguage];
    if(code){
      const native=document.createElement('details');native.className='lesson-walkthrough';native.open=true;
      const summary=document.createElement('summary');summary.textContent='Worked example · '+languages[lessonLanguage];
      native.append(summary,sectionNode({type:'code',language:lessonLanguage,code,caption:'Predict the output. Open the example in the editor and change one input.'}));
      main.append(native);
    }
  }
  main.append(walkthrough);

  const traceConfig = walkthroughFor(lesson);
  if (traceConfig && lessonLanguage === 'javascript') {
    const traceHost = document.createElement('div');
    main.append(traceHost);
    traceWalkthrough = mountTraceWalkthrough(traceHost, {lesson, config: traceConfig, language: lessonLanguage});
  }

  const practice = practiceNode(lesson);
  if (practice) main.append(practice);
  main.append(footerNode(lesson));

  // The lesson keeps the reading surface. The checkpoint lives in the code
  // workbench so the learner can read and build at the same time.
  if (workbench) {
    const intro = workbenchIntro(lesson);
    if (intro) workbench.append(intro);
    workbench.append(checkpointNode(lesson));
    workbench.scrollTop = 0;
  }
}

function workbenchIntro(lesson) {
  const fragment = document.createDocumentFragment();
  const track = trackById.get(lesson.track);
  const card = document.createElement('div');
  card.className = 'workbench-lesson';
  const eyebrow = document.createElement('span');
  eyebrow.textContent = track?.title || 'Learning path';
  const title = document.createElement('strong');
  title.textContent = lesson.title;
  card.append(eyebrow, title);
  fragment.append(card);

  const framework = lesson.id === 'rm-28-sinatra'
    ? 'sinatra'
    : lesson.id.startsWith('rails-') ? 'rails' : '';
  if (framework) {
    const link = document.createElement('a');
    link.className = 'weblab-callout';
    link.href = `./web-lab.html?framework=${framework}&lesson=${encodeURIComponent(lesson.id)}`;
    const icon = document.createElement('span');
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = '▶';
    const copy = document.createElement('div');
    const strong = document.createElement('strong');
    strong.textContent = framework === 'rails' ? 'Open the Rails request lab' : 'Build this in the Sinatra Web Lab';
    const small = document.createElement('small');
    small.textContent = framework === 'rails'
      ? 'Routes, a controller, ERB views, and a live browser preview.'
      : 'Edit routes and ERB, submit the form, and see the response in the editor.';
    copy.append(strong, small);
    const arrow = document.createElement('b');
    arrow.textContent = '→';
    arrow.setAttribute('aria-hidden', 'true');
    link.append(icon, copy, arrow);
    fragment.append(link);
  }
  return fragment;
}

function checkpointNode(lesson) {
  const checkpoint = lesson.checkpoint || { prompt: '', starter: '', expect: { kind: 'self' }, hints: [], solution: '' };
  const card = document.createElement('section');
  card.className = 'checkpoint';
  const head = document.createElement('div');
  head.className = 'checkpoint-head';
  const heading = document.createElement('div');
  const eyebrow = document.createElement('p');
  eyebrow.className = 'eyebrow';
  eyebrow.textContent = 'YOUR TURN';
  const title = document.createElement('h2');
  title.textContent = 'Checkpoint';
  const prompt = document.createElement('p');
  prompt.textContent = checkpoint.prompt;
  heading.append(eyebrow, title, prompt);
  head.append(heading);
  const body = document.createElement('div');
  body.className = 'checkpoint-body';
  const editorHost = document.createElement('div');
  editorHost.className = 'checkpoint-editor';
  editorHost.id = 'checkpoint-editor';
  const guideHost = document.createElement('div');
  guideHost.className = 'method-card-host';
  const methodCard = createMethodCard(guideHost);
  const actions = document.createElement('div');
  actions.className = 'checkpoint-actions';
  const run = document.createElement('button');
  run.type = 'button';
  run.className = 'run';
  run.textContent = 'Run & check';
  run.dataset.coreRun = '';
  const hint = document.createElement('button');
  hint.type = 'button';
  hint.className = 'text-button';
  hint.textContent = 'Hint';
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'text-button';
  reset.textContent = 'Reset';
  const solution = document.createElement('button');
  solution.type = 'button';
  solution.className = 'text-button';
  solution.textContent = 'Show solution';
  const status = document.createElement('span');
  status.className = 'run-hint';
  status.setAttribute('role', 'status');
  const language = document.createElement('select');
  language.setAttribute('aria-label','Checkpoint language');
  languageOptions(language, lessonLanguage);
  language.hidden=false;
  language.hidden=true;actions.append(run, hint, reset, solution, status);
  const hints = document.createElement('div');
  hints.className = 'hint-list';
  const result = document.createElement('div');
  result.className = 'checkpoint-result';
  result.setAttribute('role', 'status');
  const solutionBox = document.createElement('div');
  solutionBox.className = 'solution-box';
  solutionBox.hidden = true;
  const solutionPre = document.createElement('pre');
  const languageNote = document.createElement('p');
  languageNote.className = 'lesson-language-note';
  languageNote.setAttribute('aria-live', 'polite');
  const compiledSolutions = {c:cLessonSolutions,go:goLessonSolutions, java:javaLessonSolutions, cpp:cppLessonSolutions, rust:rustLessonSolutions, csharp:csharpLessonSolutions};
  const nativeCheckpoint = Boolean(checkpoint.language && checkpoint.language === lessonLanguage);
  const starterFor = () => nativeCheckpoint ? checkpoint.starter || '' : course || lessonLanguage === 'javascript' ? checkpoint.starter || '' : '';
  const selectedSolution = () => nativeCheckpoint ? checkpoint.solution || '' : course ? checkpoint.solution : lessonLanguage === 'javascript' ? checkpoint.solution
    : compiledSolutions[lessonLanguage]?.[lesson.id] ?? lessonSolutions[lesson.id]?.[lessonLanguage];
  solutionPre.textContent = selectedSolution() || '';
  const useSolution = document.createElement('button');
  useSolution.type = 'button';
  useSolution.className = 'text-button';
  useSolution.textContent = 'Use as my draft';
  useSolution.onclick = () => {
    checkpointEditor?.setValue(selectedSolution() || '');
    saveDraft();
    toast('Reference solution copied into the editor. Read it, then change something.');
  };
  solutionBox.append(useSolution, solutionPre);
  const workspace=document.createElement('div');workspace.className='learning-workspace';
  const resultPanel=document.createElement('section');resultPanel.className='learning-output';
  const resultTitle=document.createElement('h3');resultTitle.textContent='Output & check';
  result.textContent='Run your code to see the result here.';
  const replayHost=document.createElement('div');replayHost.className='checkpoint-replay-host';
  checkpointReplay=mountCheckpointReplay(replayHost);
  resultPanel.append(resultTitle,result,replayHost);
  workspace.append(editorHost,resultPanel);
  body.append(languageNote, workspace, guideHost, actions, hints, solutionBox);
  card.append(head, body);

  function mountCheckpoint() {
    if (!editorHost.isConnected) return;
    languageNote.textContent = nativeCheckpoint ? '' : lessonLanguageNotes[lesson.id]?.[lessonLanguage] || '';
    if(!nativeCheckpoint && lessonLanguage!=='javascript')languageNote.textContent=[languageNote.textContent, selectedSolution() ? 'Use Show solution to inspect a complete reference in this language. Write your own version in the editor.' : 'Write a solution in this language. The JavaScript walkthrough provides the input data.'].filter(Boolean).join(' ');
    languageNote.hidden = !languageNote.textContent;
    checkpointEditor?.destroy();
    methodCard.hide();
    solution.hidden = !selectedSolution();
    solutionPre.textContent=selectedSolution() || '';
    solutionBox.hidden = true;
    solution.textContent = 'Show solution';
    // The workbench is a focused, boot.dev-style code rail. A lean editor keeps
    // the lesson visible and avoids stacking the full value/insight workspace
    // inside a narrow column.
    checkpointEditor = createEditor(editorHost, {language:lessonLanguage,surface:'popout',
      value: progress.drafts[draftId(lesson.id)] ?? starterFor(),
      label: `${lesson.title} checkpoint editor`,
      tokenize: tokenizers[lessonLanguage],
      autoIndent: true,
      complete: context => completeWithRuntime(lessonLanguage,checkpointEditor?.getValue() || '',checkpointEditor?.getCaret() || 0,context),
      onReferenceUpdate: reference => {
        methodCard.show({
          owner: reference.type,
          name: reference.method,
          signature: reference.signature,
          description: reference.description,
          example: [reference.example, reference.preview].filter(Boolean).join('\n'),
          returns: ''
        });
      },
      onSelection: (value, parent) => {
        if (!checkpointEditor || lessonLanguage !== 'javascript') return;
        const inferred = parent
          ? inferContext(checkpointEditor.getValue(), checkpointEditor.getCaret(), 'javascript', parent.receiver, parent.chain)
          : null;
        methodCard.show(guideFor(value, inferred?.type || ''));
      },
      onChange: () => {
        methodCard.hide();
        saveDraft();
      }
    });
  }
  language.onchange = () => {
    saveDraft();
    lessonLanguage = language.value;
    const url=new URL(location.href);url.searchParams.set('language',lessonLanguage);url.searchParams.delete('course');history.replaceState(null,'',url);
    renderSidebar();renderProgress();renderLesson();
  };
  // Mount after the card is inserted into the workbench, but without waiting
  // for a paint. This keeps the checkpoint ready even when Learn is opened in
  // a background tab, where requestAnimationFrame is paused.
  queueMicrotask(()=>{mountCheckpoint();publishBrainState({kind:'start',code:checkpointEditor?.getValue() || '',title:lesson.title+' · checkpoint',output:{prompt:checkpoint.prompt,expected:checkpoint.expect},host:resultPanel});});

  let previousAttempt = null;

  let hintIndex = 0;
  hint.onclick = () => {
    if (hintIndex >= (checkpoint.hints || []).length) {
      toast('No more hints. Ask the coach for a nudge.');
      return;
    }
    const item = document.createElement('div');
    item.className = 'hint-item';
    item.textContent = nativeCheckpoint || lessonLanguage === 'javascript' ? checkpoint.hints[hintIndex] : (lessonLanguageNotes[lesson.id]?.[lessonLanguage] || 'Follow the checkpoint requirements and inspect your output.');
    hints.append(item);
    hintIndex++;
    hint.textContent = hintIndex >= (checkpoint.hints || []).length || !(nativeCheckpoint || lessonLanguage==='javascript') ? 'No more hints' : `Hint ${hintIndex + 1}`;
    if(!(nativeCheckpoint || lessonLanguage==='javascript'))hintIndex=(checkpoint.hints || []).length;
  };
  reset.onclick = () => {
    checkpointEditor?.setValue(starterFor());
    saveDraft();
    previousAttempt = null;
    checkpointReplay?.reset();
    resultPanel.classList.remove('has-replay');
    result.className = 'checkpoint-result';
    result.textContent = '';
  };
  solution.onclick = () => {
    solutionBox.hidden = !solutionBox.hidden;
    solution.textContent = solutionBox.hidden ? 'Show solution' : 'Hide solution';
  };
  run.onclick = async () => {
    if (!checkpointEditor) return;
    run.disabled = true;
    status.textContent = 'Running in a fresh worker…';
    result.className = 'checkpoint-result';
    result.textContent = '';
    checkpointReplay?.reset();
    resultPanel.classList.remove('has-replay');
    const code = checkpointEditor.getValue();
    let recorded;
    try {
      recorded = await recordExecution(null, lessonLanguage, code);
    } catch (error) {
      recorded = {source: code, output: '', error: error?.message || String(error), trace: null};
    }
    const output = String(recorded?.output || '');
    const traceError = recorded?.trace?.error;
    const rawError = recorded?.error;
    const errorText = typeof rawError === 'string'
      ? rawError
      : rawError
        ? [rawError.type, rawError.message].filter(Boolean).join(': ')
        : traceError
          ? [traceError.type, traceError.message].filter(Boolean).join(': ')
          : '';
    lastCheck = errorText ? `${errorText}\n${output}`.trim() : output;
    if (errorText) {
      previousAttempt = {ok: false, code};
      status.textContent = '';
      result.className = 'checkpoint-result fail';
      result.textContent = `${errorText}${output ? `\n\nOutput:\n${output}` : ''}`;
      checkpointReplay?.show({
        expect: checkpoint.expect,
        output,
        trace: recorded?.trace,
        source: recorded?.source || code,
        passed: false,
        milestone: '',
        error: errorText
      });
      resultPanel.classList.add('has-replay');
      run.disabled = false;
      publishBrainState({kind:'error',code,output:{error:errorText,output,expected:checkpoint.expect},title:lesson.title+' checkpoint',host:resultPanel});
      return;
    }
    const passed = comparison(checkpoint.expect || { kind: 'self' }, output);
    publishBrainState({kind:passed===true?'success':'mismatch',code,output:{actual:output,expected:checkpoint.expect},title:lesson.title+' checkpoint',host:resultPanel});
    const wasComplete = Boolean(progress.completed[draftId(lesson.id)]);
    let milestone = '';
    if (passed === true) {
      if (previousAttempt?.ok === false && previousAttempt.code !== code) milestone = 'recovered';
      else if (!wasComplete) milestone = 'first-pass';
    }
    previousAttempt = {ok: passed !== false, code};
    checkpointReplay?.show({
      expect: checkpoint.expect,
      output,
      trace: recorded?.trace,
      source: recorded?.source || code,
      passed,
      milestone
    });
    resultPanel.classList.add('has-replay');
    if (passed === null) {
      result.className = 'checkpoint-result';
      result.textContent = `Program ran.\n\n${expectationText(checkpoint.expect)}\n\nOutput:\n${output || '(no output)'}`;
      status.textContent = 'Reviewed by you or the coach.';
      if (!card.querySelector('[data-mark]')) {
        const mark = document.createElement('button');
        mark.type = 'button';
        mark.className = 'outline';
        mark.dataset.mark = '1';
        mark.textContent = 'Mark this lesson done';
        mark.onclick = () => {
          markComplete(lesson.id);
          mark.remove();
        };
        actions.append(mark);
      }
    } else if (passed) {
      result.className = 'checkpoint-result pass';
      result.textContent = milestone === 'first-pass'
        ? 'First pass. The expected and actual output match.'
        : milestone === 'recovered'
          ? 'Bug fixed. The expected and actual output match.'
          : 'Passed. The expected and actual output match.';
      status.textContent = 'Nice. Lesson marked complete.';
      markComplete(lesson.id);
    } else {
      result.className = 'checkpoint-result fail';
      result.textContent = 'Not yet. Compare the expected and actual output below.';
      status.textContent = 'Compare the expected and actual output closely.';
    }
    if (passed !== null) {
      const detail = passed
        ? `Output matched: ${(output || '(no output)').slice(0, 180)}`
        : `Expected: ${expectationText(checkpoint.expect).replace(/\s+/g, ' ').slice(0, 220)} · Got: ${(output || '(no output)').replace(/\s+/g, ' ').slice(0, 120)}`;
      const captured = captureCheckpointOutcome(browserStorage(), {
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        language: lessonLanguage,
        prompt: checkpoint.prompt,
        passed,
        detail
      });
      if (captured?.saved) window.dispatchEvent(new Event(RECALL_UPDATED_EVENT));
    }
    run.disabled = false;
  };
  return card;
}

function saveDraft() {
  if (!activeLesson || !checkpointEditor) return;
  focusSnippet = null;
  progress.drafts[draftId(activeLesson.id)] = checkpointEditor.getValue();
  progress.lastId = activeLesson.id;
  clearTimeout(saveDraft.timer);
  saveDraft.timer = setTimeout(save, 250);
}

function footerNode(lesson) {
  const index = ordered.indexOf(lesson);
  const previous = ordered[index - 1];
  const next = ordered[index + 1];
  const foot = document.createElement('nav');
  foot.className = 'lesson-foot';
  if (previous) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pill-button';
    button.textContent = `← ${previous.title}`;
    button.onclick = () => openLesson(previous.id);
    foot.append(button);
  }
  if (next) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pill-button next';
    button.textContent = `Next: ${next.title} →`;
    button.onclick = () => openLesson(next.id);
    foot.append(button);
  }
  return foot;
}

function setLearnTab(tab) {
  const next = tab === 'code' ? 'code' : 'lesson';
  document.body.dataset.learnTab = next;
  for (const button of document.querySelectorAll('button[data-learn-tab]')) {
    button.setAttribute('aria-selected', String(button.dataset.learnTab === next));
  }
}

function openPathModal() {
  const modal = $('#path-modal');
  if (!modal) return;
  updatePathHead();
  if (typeof modal.showModal === 'function') {
    if (!modal.open) modal.showModal();
  } else {
    modal.setAttribute('open', '');
  }
  // A 101-lesson path is long. Open at the lesson the learner is on, not at
  // the very first lesson every time. The app is zoomed to .88, so convert the
  // physical rect into the scroll container's CSS unit rather than relying on
  // scrollIntoView across a zoomed fixed dialog.
  // A timeout rather than rAF: Learn may be opened in a background tab, where
  // rAF is paused but the dialog still needs to open on the current lesson.
  setTimeout(() => {
    const body = modal.querySelector('.path-modal-body');
    const current = modal.querySelector('.lesson-link[aria-current="true"]');
    if (!body || !current) return;
    const bodyRect = body.getBoundingClientRect();
    const currentRect = current.getBoundingClientRect();
    body.scrollTop += (currentRect.top - (bodyRect.top + bodyRect.height / 2)) / .88;
  }, 30);
}

function closePathModal() {
  const modal = $('#path-modal');
  if (!modal) return;
  if (modal.open) modal.close();
  else modal.removeAttribute('open');
}

const trackLoads = new Map();
function hydrateTrack(trackId) {
  if (!hasContentPack(trackId)) return Promise.resolve(false);
  if (trackLoads.has(trackId)) return trackLoads.get(trackId);
  const load = loadTrackCurriculum(trackId).then(pack => {
    if (!pack) return false;
    for (const lesson of pack.lessons) {
      const target = byId.get(lesson.id);
      if (target) Object.assign(target, lesson);
    }
    renderSidebar();
    renderProgress();
    const current = activeLesson && byId.get(activeLesson.id);
    if (current && !activeLesson.sections) {
      activeLesson = current;
      renderLesson();
    }
    return true;
  }).catch(error => {
    trackLoads.delete(trackId);
    throw error;
  });
  trackLoads.set(trackId, load);
  return load;
}

let openingLesson = 0;
async function openLesson(id) {
  const token = ++openingLesson;
  let lesson = byId.get(id);
  if (!lesson) return;
  if (!lesson.sections) {
    if (!hasContentPack(lesson.track)) {
      toast('This lesson is missing its content pack.');
      return;
    }
    try {
      const loaded = await hydrateTrack(lesson.track);
      if (!loaded) {
        toast('This lesson could not be loaded.');
        return;
      }
    } catch (error) {
      console.error('Could not load the lesson content.', error);
      toast('Could not load this lesson. Check your connection and try again.');
      return;
    }
    if (token !== openingLesson) return;
    lesson = byId.get(id);
  }
  if (!lesson?.sections) {
    toast('This lesson could not be loaded.');
    return;
  }
  if (!lesson) return;
  if (activeLesson && checkpointEditor) {
    progress.drafts[draftId(activeLesson.id)] = checkpointEditor.getValue();
  }
  const previousTrackLanguage = activeLesson ? trackById.get(activeLesson.track)?.language : '';
  const trackLanguage = trackById.get(lesson.track)?.language;
  if (trackLanguage && Object.hasOwn(languages, trackLanguage)) lessonLanguage = trackLanguage;
  else if (previousTrackLanguage) lessonLanguage = 'javascript';
  activeId = id;
  activeLesson = lesson;
  focusSnippet = null;
  progress.lastId = id;
  lastCheck = '';
  save();
  const lessonURL=new URL(location.href);
  lessonURL.searchParams.set('lesson',id);
  lessonURL.searchParams.set('language',lessonLanguage);
  history.replaceState(null,'',lessonURL);
  renderSidebar();
  renderLesson();
  setLearnTab('lesson');
  const main = $('#lesson-main');
  if (main) main.scrollTop = 0;
  main?.focus?.({preventScroll: true});
}

const coach = lazyCoach({
  context: () => {
    const checkpoint = activeLesson?.checkpoint;
    const inNotebook = notebook ? notebook.isOpen() : false;
    return {
      mode: 'lesson',
      language: inNotebook ? notebook.getLanguage() : lessonLanguage,
      title: activeLesson ? activeLesson.title + (inNotebook ? ' · notebook' : focusSnippet ? ' · example' : '') : '',
      code: inNotebook ? notebook.getValue() : focusSnippet || (checkpointEditor ? checkpointEditor.getValue() : ''),
      selection: checkpointEditor?.getSelection?.() || '',
      output: inNotebook || focusSnippet ? '' : lastCheck,
      details: activeLesson
        ? [
            `Track: ${trackById.get(activeLesson.track)?.title || ''}`,
            `Lesson summary: ${activeLesson.summary}`,
            `Objectives: ${(activeLesson.objectives || []).join('; ')}`,
            inNotebook ? `The learner is editing "${notebook.getTitle()}" in the code notebook.` : '',
            focusSnippet ? 'The learner asked about the example currently shown in the coach context.' : '',
            checkpoint ? `Checkpoint: ${checkpoint.prompt}` : '',
            checkpoint ? `Expected: ${expectationText(checkpoint.expect || { kind: 'self' })}` : ''
          ].filter(Boolean).join('\n')
        : ''
    };
  },
  insert: text => {
    if (!checkpointEditor) return;
    checkpointEditor.insert(text);
    saveDraft();
  }
});

notebook = createNotebook({
  onAsk: ({ title }) => {
    coach.open();
    coach.ask(`Explain this notebook example ("${title}") in plain language, then ask me one question about it.`);
  }
});
initLibrary({
  getEditor: () => (notebook && notebook.isOpen() ? notebook.getEditor() : checkpointEditor)
});

$('#path-open')?.addEventListener('click', openPathModal);
$('#path-close')?.addEventListener('click', closePathModal);
$('#path-modal')?.addEventListener('click', event => {
  if (event.target === event.currentTarget) closePathModal();
});
for (const button of document.querySelectorAll('button[data-learn-tab]')) {
  button.addEventListener('click', () => setLearnTab(button.dataset.learnTab));
}
window.addEventListener('hashchange', () => {
  if (location.hash === '#checkpoint-editor') {
    setLearnTab('code');
    requestAnimationFrame(() => $('#checkpoint-editor')?.scrollIntoView({block: 'start', behavior: 'smooth'}));
  }
});

renderSidebar();
renderProgress();
const initialParams = new URLSearchParams(location.search);
const requested = initialParams.get('lesson');
const languageStart = requestedLanguage ? ordered.find(id => byId.get(id)?.language === requestedLanguage) : '';
const initial = byId.has(requested) ? requested : languageStart || (byId.has(progress.lastId) ? progress.lastId : ordered[0]?.id);
if (initial) openLesson(initial);
