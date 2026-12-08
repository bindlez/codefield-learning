import { $, node, button } from './learning-lab-dom.js';
import { state, saveState } from './learning-lab-state.js';

const INTERLEAVE = [
  {
    situation: 'You are seeing recursion for the first time and still struggle to trace a base case.',
    answer: 'block',
    why: 'Build the basic model first. Interleaving before the procedure is stable adds decision load without a strategy to choose.'
  },
  {
    situation: 'You can write each loop on its own, but freeze when a problem does not say which loop to use.',
    answer: 'interleave',
    why: 'The bottleneck is strategy selection. Mix similar problems and require yourself to name the cue before writing the code.'
  },
  {
    situation: 'You are memorising new vocabulary words for a language exam.',
    answer: 'block',
    why: 'Spacing is valuable, but the evidence for interleaving word lists is weak or reversed. Do not force a technique just because it is famous.'
  },
  {
    situation: 'You confuse map, filter, and reduce when the exercise has no method label.',
    answer: 'interleave',
    why: 'These are similar enough to confuse, and the hard part is choosing. A mixed set with feedback on the cue teaches discrimination.'
  },
  {
    situation: 'You have three weeks until an exam, know the basics, and the exam mixes topics.',
    answer: 'interleave',
    why: 'The practice format should resemble the test format. Mix the topics, keep feedback specific, and review the errors.'
  },
  {
    situation: 'Your syntax is still shaky and every attempt becomes a fight with brackets.',
    answer: 'block',
    why: 'Reduce extraneous load. A short blocked drill makes the syntax automatic enough that interleaving later targets the real decision.'
  }
];

export function mountInterleave() {
  const stage = $('#interleave-stage');
  const score = $('#interleave-score');
  const result = $('#interleave-result');
  if (!stage) return;

  function updateScore() {
    const answered = Object.keys(state.interleave).length;
    const correct = INTERLEAVE.reduce((total, item, index) => total + (state.interleave[index] === item.answer ? 1 : 0), 0);
    score.innerHTML = `<strong>${answered ? `${correct}/${answered}` : '—'}</strong><span>${answered ? 'decided' : 'of 6 to decide'}</span>`;
    if (!answered) {
      result.textContent = 'Choose a default for each situation.';
      result.className = 'lab-result';
    } else if (answered < INTERLEAVE.length) {
      result.textContent = `${answered} of ${INTERLEAVE.length} decided. Keep the explanation in view.`;
      result.className = 'lab-result';
    } else {
      result.textContent = `${correct} of ${INTERLEAVE.length} correct. The rule is “block to build; interleave to choose.”`;
      result.className = 'lab-result is-complete';
    }
  }

  function render() {
    stage.replaceChildren();
    INTERLEAVE.forEach((item, index) => {
      const card = node('article', 'interleave-card');
      const answered = state.interleave[index] !== undefined;
      card.append(node('p', 'interleave-situation', item.situation));
      const actions = node('div', 'myth-actions');
      for (const [value, label] of [['block', 'Block first'], ['interleave', 'Interleave']]) {
        const choice = button(label, 'lab-button small', () => {
          state.interleave[index] = value;
          saveState();
          render();
        });
        if (answered) {
          choice.disabled = true;
          if (value === item.answer) choice.classList.add('is-correct');
          if (state.interleave[index] === value && value !== item.answer) choice.classList.add('is-wrong');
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

  $('#interleave-reset')?.addEventListener('click', () => {
    state.interleave = {};
    saveState();
    render();
    result.textContent = 'Reset. Try the situations again without looking at the explanations.';
  });

  render();
}
