import { $, node, button } from './learning-lab-dom.js';
import { state, saveState } from './learning-lab-state.js';

const MYTHS = [
  {
    claim: 'A short, effortful recall attempt followed by feedback is a strong way to learn.',
    fact: true,
    why: 'Retrieval practice is one of the best-supported techniques in the literature. The effort of producing the answer, followed by a correction, strengthens later access more than rereading alone.'
  },
  {
    claim: 'Matching instruction to your visual, auditory, or kinaesthetic learning style reliably improves learning.',
    fact: false,
    why: 'The matching hypothesis needs a crossover interaction: visual learners should do better with visual instruction and auditory learners with auditory instruction. Controlled studies generally do not find it. Preferences are real; the instructional matching claim is not supported.'
  },
  {
    claim: 'People use only about 10% of their brain.',
    fact: false,
    why: 'Modern imaging shows widespread activity across the brain, including during routine tasks and sleep. There is no dormant 90% waiting to be unlocked. Improvement comes from practice, feedback, sleep, and retrieval.'
  },
  {
    claim: 'Spacing practice over days usually beats massing the same total time for long-term retention.',
    fact: true,
    why: 'The spacing effect is one of the most reliable findings in learning science. Multiple returns with delays support durable retention better than a single massed session, especially when the test is later.'
  },
  {
    claim: 'Rereading is the most effective use of study time because it feels fluent.',
    fact: false,
    why: 'Fluency is a misleading cue. Rereading makes the text easier to process, which feels like knowing, but it does not practise reconstruction. Closed-book retrieval exposes the gap.'
  },
  {
    claim: 'Mixing similar problem types can improve your ability to choose the right strategy.',
    fact: true,
    why: 'Interleaving helps when learners must discriminate between similar cases. It is not random mixing: the contrast has to be meaningful, and the basics usually need a short blocked phase first.'
  },
  {
    claim: 'Sleep is downtime and has little to do with memory.',
    fact: false,
    why: 'Sleep supports consolidation, attention, and mood. The details are still studied, but losing sleep to cram is usually a bad trade for the next day’s encoding and retrieval.'
  },
  {
    claim: 'Interleaving is always better than blocked practice, even on the first day with a new procedure.',
    fact: false,
    why: 'Block first to build a stable procedure; interleave once the learner can execute the basics and the bottleneck is choosing between them. Interleaving too early can be noise, not desirable difficulty.'
  },
  {
    claim: 'Some people are left-brained and logical; others are right-brained and creative.',
    fact: false,
    why: 'The hemispheres have some specialised functions, but complex tasks recruit distributed networks across both. A personality type based on hemispheric dominance is not supported.'
  },
  {
    claim: 'A short nap can support alertness and memory, but it does not replace practice.',
    fact: true,
    why: 'Short naps can improve alertness and may support memory, with effects depending on duration, timing, and the person. Sleep is a support, not a substitute for retrieval and feedback.'
  }
];

export function mountMyths() {
  const stage = $('#myth-stage');
  const score = $('#myth-score');
  const result = $('#myth-result');
  if (!stage) return;

  function updateScore() {
    const answered = Object.keys(state.myth).length;
    const correct = MYTHS.reduce((total, item, index) => total + (state.myth[index] === item.fact ? 1 : 0), 0);
    score.innerHTML = `<strong>${answered ? `${correct}/${answered}` : '—'}</strong><span>${answered ? 'settled' : 'of 10 to settle'}</span>`;
    if (!answered) {
      result.textContent = 'Choose a verdict for each statement.';
      result.className = 'lab-result';
    } else if (answered < MYTHS.length) {
      result.textContent = `${answered} of ${MYTHS.length} settled. Keep going; the explanations are the lesson.`;
      result.className = 'lab-result';
    } else {
      const message = correct === MYTHS.length
        ? 'All ten settled correctly. The next test is whether you can explain each correction without the card in front of you.'
        : correct >= 9
          ? 'Your instincts are well calibrated. Check the explanation for the one you missed.'
          : correct >= 7
          ? 'A solid base. The misses are probably the most useful cards here.'
          : 'Plenty to unlearn — that is normal, and it is exactly why this lab exists. Read each correction.';
      result.textContent = `${correct} of ${MYTHS.length} correct. ${message}`;
      result.className = 'lab-result is-complete';
    }
  }

  function render() {
    stage.replaceChildren();
    MYTHS.forEach((item, index) => {
      const card = node('article', 'myth-card');
      const answered = state.myth[index] !== undefined;
      card.dataset.answered = answered ? 'true' : 'false';
      const head = node('div', 'myth-card-head');
      head.append(node('span', 'myth-number', String(index + 1).padStart(2, '0')));
      head.append(node('p', 'myth-claim', item.claim));
      card.append(head);
      const actions = node('div', 'myth-actions');
      for (const [value, label] of [[true, 'Fact'], [false, 'Myth']]) {
        const choice = button(label, 'lab-button small', () => {
          state.myth[index] = value;
          saveState();
          render();
        });
        if (answered) {
          choice.disabled = true;
          if (value === item.fact) choice.classList.add('is-correct');
          if (state.myth[index] === value && value !== item.fact) choice.classList.add('is-wrong');
        }
        actions.append(choice);
      }
      card.append(actions);
      const explain = node('p', 'myth-explain', item.why);
      explain.hidden = !answered;
      card.append(explain);
      stage.append(card);
    });
    updateScore();
  }

  $('#myth-reset')?.addEventListener('click', () => {
    state.myth = {};
    saveState();
    render();
    result.textContent = 'Reset. Your first instincts are often the most informative.';
  });

  render();
}
