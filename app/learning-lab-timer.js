import { $, $$ } from './learning-lab-dom.js';
import { clamp, formatClock } from './learning-lab-model.js';

const TEACH_PROMPTS = [
  'Explain the difference between recognition and retrieval, with one example.',
  'Why does a worked example help a novice but become redundant for an expert?',
  'What makes a practice set interleaved rather than merely random?',
  'How would you explain the learning-styles myth to a friend without dismissing their experience?',
  'Design a three-return spacing plan for a deadline in 21 days.',
  'What is the difference between fluency and durable learning?',
  'Turn a recent mistake into a four-field error-log entry.',
  'How do you know whether your confidence is calibrated?'
];

export function mountTimer() {
  const display = $('#timer-display');
  const fill = $('#timer-fill');
  const meter = $('.timer-meter');
  const status = $('#timer-status');
  const startButton = $('#timer-start');
  const pauseButton = $('#timer-pause');
  const resetButton = $('#timer-reset');
  const tabs = $$('.timer-tab');
  const teachPanel = $('#teach-panel');
  const teachPrompt = $('#teach-prompt');
  const teachNext = $('#teach-next');
  const intention = $('#timer-intention');
  if (!display || !startButton) return;

  let mode = 'focus';
  let duration = 25 * 60;
  let remaining = duration;
  let endsAt = 0;
  let interval = 0;
  let running = false;

  function render() {
    display.textContent = formatClock(remaining);
    const elapsed = duration ? clamp(((duration - remaining) / duration) * 100, 0, 100) : 0;
    fill.style.width = `${elapsed}%`;
    meter?.setAttribute('aria-valuenow', String(Math.round(elapsed)));
    startButton.disabled = running || remaining === 0;
    pauseButton.disabled = !running;
    display.classList.toggle('is-low', remaining <= 10 && remaining > 0);
    display.classList.toggle('is-done', remaining === 0);
  }

  function announce(text) {
    status.textContent = text;
  }

  function stopInterval() {
    clearInterval(interval);
    interval = 0;
  }

  function tick() {
    remaining = Math.max(0, (endsAt - Date.now()) / 1000);
    if (remaining <= 0) {
      remaining = 0;
      running = false;
      stopInterval();
      announce(mode === 'teach'
        ? 'Two minutes are up. Stop talking. Write the one sentence you would keep.'
        : 'Time. Stop. Write one line about what you produced, then stand up.');
      render();
      return;
    }
    render();
  }

  function start() {
    if (running) return;
    if (remaining <= 0) remaining = duration;
    endsAt = Date.now() + remaining * 1000;
    running = true;
    stopInterval();
    interval = setInterval(tick, 250);
    announce(mode === 'teach'
      ? 'Teach it out loud. Plain language first; jargon later.'
      : intention?.value.trim()
        ? `One job: ${intention.value.trim()}`
        : 'One job. Name the artefact you will finish.');
    render();
  }

  function pause() {
    if (!running) return;
    remaining = Math.max(0, (endsAt - Date.now()) / 1000);
    running = false;
    stopInterval();
    announce('Paused. The clock is not the point; the artefact is.');
    render();
  }

  function reset() {
    running = false;
    stopInterval();
    remaining = duration;
    announce('Ready when you are.');
    render();
  }

  function setMode(next) {
    mode = next;
    duration = mode === 'teach' ? 2 * 60 : 25 * 60;
    remaining = duration;
    running = false;
    stopInterval();
    tabs.forEach(tab => {
      const active = tab.dataset.timerMode === mode;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    if (teachPanel) teachPanel.hidden = mode !== 'teach';
    announce(mode === 'teach' ? 'Two minutes to teach one idea. Notes closed.' : 'Twenty-five minutes. One intention, one artefact.');
    render();
  }

  startButton.addEventListener('click', start);
  pauseButton.addEventListener('click', pause);
  resetButton?.addEventListener('click', reset);
  tabs.forEach(tab => tab.addEventListener('click', () => setMode(tab.dataset.timerMode)));

  teachNext?.addEventListener('click', () => {
    if (!teachPrompt) return;
    const current = teachPrompt.textContent;
    let next = current;
    while (next === current) next = TEACH_PROMPTS[Math.floor(Math.random() * TEACH_PROMPTS.length)];
    teachPrompt.textContent = next;
    remaining = duration;
    running = false;
    stopInterval();
    announce('New prompt. Two minutes, from memory.');
    render();
  });

  setMode('focus');
  if (teachPrompt) teachPrompt.textContent = TEACH_PROMPTS[Math.floor(Math.random() * TEACH_PROMPTS.length)];
  window.addEventListener('pagehide', stopInterval, { once: true });
}
