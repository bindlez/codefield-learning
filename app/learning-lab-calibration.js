import { $, node } from './learning-lab-dom.js';
import { calibrationReading } from './learning-lab-model.js';

const QUIZ = [
  {
    question: 'Which activity is most likely to improve long-term retention?',
    options: ['Rereading the chapter twice', 'Highlighting the key sentences', 'Closed-book recall followed by feedback', 'Copying the summary into a new document'],
    answer: 2,
    why: 'Retrieval practice with feedback asks you to reconstruct and correct. Rereading and highlighting mainly increase familiarity.'
  },
  {
    question: 'What does interleaving primarily train?',
    options: ['Typing speed', 'Choosing and discriminating between strategies', 'Memorising definitions', 'Reading faster'],
    answer: 1,
    why: 'Interleaving is most useful when similar cases require different strategies and the learner must decide which one applies.'
  },
  {
    question: 'What does the evidence say about matching instruction to visual, auditory, or kinaesthetic styles?',
    options: ['It has strong support in controlled studies', 'It works only for children', 'It lacks the crossover interaction needed to support the matching claim', 'It is the best way to teach programming'],
    answer: 2,
    why: 'The required crossover interaction is generally missing. Use multiple representations when they carry different structure, not because they match a label.'
  },
  {
    question: 'For an exam in 30 days, when should the first spaced review usually happen?',
    options: ['Only the night before', 'Around 3–5 days in, then again later', 'Immediately, then never', 'Only after the exam'],
    answer: 1,
    why: 'A rough heuristic is a gap of about 10–20% of the retention interval. For 30 days, that suggests an early return around 3–6 days, followed by later returns.'
  },
  {
    question: 'What is a desirable difficulty?',
    options: ['Any difficulty, because harder is always better', 'Effortful processing that improves retention or transfer', 'A confusing layout that makes you work harder', 'A task you cannot possibly complete'],
    answer: 1,
    why: 'The difficulty has to be productive: it should trigger encoding or retrieval that supports learning, not extraneous friction or impossible load.'
  }
];

export function mountCalibration() {
  const stage = $('#calibration-stage');
  const result = $('#calibration-result');
  const submit = $('#calibration-submit');
  const reset = $('#calibration-reset');
  const predicted = $('#calibration-predicted');
  const predictedLabel = $('#calibration-predicted-label');
  if (!stage || !result || !submit) return;

  let scored = false;
  const answers = new Map();
  const confidence = new Map(QUIZ.map((_, index) => [index, 60]));

  function render() {
    stage.replaceChildren();
    scored = false;
    answers.clear();
    confidence.forEach((_, index) => confidence.set(index, 60));
    if (predicted) {
      predicted.value = '3';
      predicted.disabled = false;
    }
    if (predictedLabel) predictedLabel.textContent = '3';
    QUIZ.forEach((item, index) => {
      const card = node('article', 'calibration-card');
      const head = node('div', 'calibration-head');
      head.append(node('span', 'myth-number', String(index + 1).padStart(2, '0')));
      const heading = node('h3', '', item.question);
      heading.id = `calibration-q${index}-label`;
      head.append(heading);
      card.append(head);
      const options = node('div', 'calibration-options');
      options.setAttribute('role', 'radiogroup');
      options.setAttribute('aria-labelledby', heading.id);
      item.options.forEach((option, optionIndex) => {
        const label = node('label', 'calibration-option');
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = `cal-q${index}`;
        input.value = String(optionIndex);
        input.addEventListener('change', () => {
          if (scored) return;
          answers.set(index, optionIndex);
          card.classList.remove('needs-answer');
        });
        label.append(input, node('span', '', option));
        options.append(label);
      });
      card.append(options);
      const confidenceRow = node('label', 'confidence-row');
      const confidenceLabel = node('span', 'confidence-label', `Confidence: ${confidence.get(index)}%`);
      const range = document.createElement('input');
      range.type = 'range';
      range.min = '0';
      range.max = '100';
      range.step = '5';
      range.value = String(confidence.get(index));
      range.setAttribute('aria-label', `Confidence for question ${index + 1}`);
      range.addEventListener('input', () => {
        confidence.set(index, Number(range.value));
        confidenceLabel.textContent = `Confidence: ${range.value}%`;
      });
      confidenceRow.append(confidenceLabel, range);
      card.append(confidenceRow);
      const explain = node('p', 'calibration-explain');
      explain.hidden = true;
      card.append(explain);
      stage.append(card);
    });
    result.replaceChildren();
    result.className = 'calibration-result';
    submit.disabled = false;
    submit.textContent = 'Score my calibration';
    predicted.disabled = false;
  }

  predicted?.addEventListener('input', () => {
    predictedLabel.textContent = predicted.value;
  });

  submit.addEventListener('click', () => {
    if (scored) return;
    const unanswered = QUIZ.map((_, index) => index).filter(index => !answers.has(index));
    if (unanswered.length) {
      for (const index of unanswered) {
        stage.children[index]?.classList.add('needs-answer');
      }
      result.className = 'calibration-result is-warning';
      result.textContent = `Answer all five questions first. Missing: ${unanswered.map(index => index + 1).join(', ')}.`;
      stage.children[unanswered[0]]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    scored = true;
    submit.disabled = true;
    submit.textContent = 'Scored';
    predicted.disabled = true;
    let score = 0;
    QUIZ.forEach((item, index) => {
      const card = stage.children[index];
      const picked = answers.get(index);
      const isCorrect = picked === item.answer;
      if (isCorrect) score += 1;
      for (const [optionIndex, input] of [...card.querySelectorAll('input[type="radio"]')].entries()) {
        input.disabled = true;
        const label = input.closest('label');
        if (optionIndex === item.answer) label.classList.add('is-correct');
        if (optionIndex === picked && !isCorrect) label.classList.add('is-wrong');
      }
      const explain = card.querySelector('.calibration-explain');
      explain.hidden = false;
      explain.textContent = `${isCorrect ? 'Correct. ' : `The answer is ${String.fromCharCode(65 + item.answer)}. `}${item.why}`;
      card.classList.remove('needs-answer');
    });

    for (const range of stage.querySelectorAll('input[type="range"]')) range.disabled = true;
    const predictedScore = Number(predicted.value);
    const reading = calibrationReading({
      predictedScore,
      score,
      confidences: [...confidence.values()]
    });

    result.className = 'calibration-result is-complete';
    const summary = node('div', 'calibration-summary');
    for (const [label, value] of [
      ['Predicted', `${predictedScore} / 5`],
      ['Actual', `${score} / 5`],
      ['Average confidence', `${Math.round(reading.avgConfidence)}%`],
      ['Calibration', reading.direction]
    ]) {
      const item = node('div', 'calibration-stat');
      item.append(node('small', '', label), node('strong', '', value));
      summary.append(item);
    }
    result.append(summary);
    result.append(node('p', 'calibration-advice', reading.advice));
  });

  reset?.addEventListener('click', () => {
    render();
  });

  render();
}
