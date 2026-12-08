import { $ } from './learning-lab-dom.js';
import { retentionSeries } from './learning-lab-model.js';

export function mountCurve() {
  const chart = $('#curve-chart');
  const reviewsInput = $('#curve-reviews');
  const reviewsLabel = $('#curve-reviews-label');
  const horizonSelect = $('#curve-horizon');
  const readout = $('#curve-readout');
  const copy = $('#curve-copy');
  if (!chart || !reviewsInput || !horizonSelect) return;

  const W = 720;
  const H = 300;
  const M = { top: 18, right: 20, bottom: 34, left: 44 };

  function draw() {
    const count = Number(reviewsInput.value);
    const horizon = Number(horizonSelect.value);
    reviewsLabel.textContent = String(count);
    const { spaced, baseline, final, reviews } = retentionSeries(horizon, count);
    readout.innerHTML = `<strong>${final}%</strong><span>at day ${horizon}</span>`;
    copy.textContent = count
      ? `${count} review${count === 1 ? '' : 's'} spread across the horizon. Each retrieval lifts the curve; more spacing makes the next retrieval effortful but productive.`
      : 'No reviews. The curve drops quickly — which is why a single encounter is a poor bet for durable learning.';

    const x = day => M.left + (day / horizon) * (W - M.left - M.right);
    const y = value => M.top + (1 - value / 100) * (H - M.top - M.bottom);
    const line = points => points.map((point, index) => `${index ? 'L' : 'M'} ${x(point.day).toFixed(1)} ${y(point.value).toFixed(1)}`).join(' ');

    const grid = [0, 25, 50, 75, 100].map(value =>
      `<line x1="${M.left}" y1="${y(value)}" x2="${W - M.right}" y2="${y(value)}" class="curve-grid"/>` +
      `<text x="${M.left - 8}" y="${y(value) + 4}" text-anchor="end" class="curve-axis-label">${value}%</text>`
    ).join('');

    const xTicks = [0, Math.round(horizon / 2), horizon].map(day =>
      `<text x="${x(day)}" y="${H - 10}" text-anchor="middle" class="curve-axis-label">day ${day}</text>`
    ).join('');

    const reviewDots = reviews.map(day =>
      `<circle cx="${x(day)}" cy="${y(spaced[day]?.value ?? 0)}" r="3.5" class="curve-dot"/>`
    ).join('');

    // innerHTML replaces the SVG children, including the <title> and <desc>
    // that provide its accessible name. Carry them into every redraw.
    const titleMarkup = chart.querySelector('title')?.outerHTML || '';
    const descMarkup = chart.querySelector('desc')?.outerHTML || '';
    chart.innerHTML = `
      ${titleMarkup}
      ${descMarkup}
      <rect x="0" y="0" width="${W}" height="${H}" fill="transparent"/>
      ${grid}
      ${xTicks}
      <path d="${line(baseline)}" class="curve-line no-review"/>
      <path d="${line(spaced)}" class="curve-line spaced"/>
      ${reviewDots}
      <text x="${M.left}" y="12" class="curve-axis-label">retention</text>
    `;
    const desc = chart.querySelector('desc');
    if (desc) {
      desc.textContent = count
        ? `Illustrative retention with ${count} spaced review${count === 1 ? '' : 's'} over ${horizon} days. The spaced curve ends at an estimated ${final} percent recall; the no-review curve falls faster.`
        : `Illustrative retention with no reviews over ${horizon} days. The curve falls quickly and ends at an estimated ${final} percent recall.`;
    }
  }

  reviewsInput.addEventListener('input', draw);
  horizonSelect.addEventListener('change', draw);
  draw();
}
