// Pure logic for the Learning Lab. Keeping this module free of DOM access lets
// the date handling, schedule, retention model, and calibration scoring be
// tested directly.

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, Number(value) || 0));
}

export function formatClock(seconds) {
  const safe = Math.max(0, Math.round(seconds));
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

export function localDate(value) {
  // Date-only strings are parsed as UTC midnight by the language. Build them
  // at local noon so a deadline in the Americas does not display as yesterday.
  const dateOnly = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
  const date = value instanceof Date
    ? value
    : dateOnly
      ? new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, Number(value.slice(8, 10)), 12)
      : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function isoDate(date) {
  const copy = new Date(date);
  const year = copy.getFullYear();
  const month = String(copy.getMonth() + 1).padStart(2, '0');
  const day = String(copy.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function daysUntil(date, now = new Date()) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${date}T00:00:00`);
  if (Number.isNaN(target.getTime())) return NaN;
  return Math.round((target - today) / 86400000);
}

export function scheduleOffsets(days, count) {
  const usable = Math.max(1, days - 1);
  const offsets = [];
  for (let index = 0; index < count; index += 1) {
    const offset = clamp(Math.round(usable * (index + 1) / (count + 1)), 1, usable);
    let candidate = offset;
    while (offsets.includes(candidate) && candidate < usable) candidate += 1;
    while (offsets.includes(candidate) && candidate > 1) candidate -= 1;
    offsets.push(candidate);
  }
  return [...new Set(offsets)].sort((a, b) => a - b);
}

export function reviewDays(count, horizon) {
  if (!count) return [];
  const days = new Set();
  for (let index = 0; index < count; index += 1) {
    const fraction = (index + 1) / (count + 1);
    days.add(Math.min(horizon - 1, Math.max(1, Math.round(fraction * horizon))));
  }
  return [...days].sort((a, b) => a - b);
}

export function retentionSeries(horizon, count) {
  const reviews = new Set(reviewDays(count, horizon));
  const points = [];
  let value = 100;
  let base = 100;
  let lastReview = 0;
  let strength = 3.2;
  for (let day = 0; day <= horizon; day += 1) {
    if (reviews.has(day) && day > 0) {
      base = Math.min(100, value + 50);
      strength *= 1.5;
      lastReview = day;
    }
    value = base * Math.exp(-(day - lastReview) / strength);
    points.push({ day, value });
  }
  const baseline = [...Array(horizon + 1)].map((_, day) => ({ day, value: 100 * Math.exp(-day / 1.7) }));
  const final = Math.max(0, Math.round(points[points.length - 1].value));
  return { spaced: points, baseline, final, reviews: [...reviews] };
}

export function calibrationReading({ predictedScore, score, confidences }) {
  const values = Array.isArray(confidences) ? confidences : [];
  const avgConfidence = values.length
    ? values.reduce((sum, value) => sum + Number(value), 0) / values.length
    : 0;
  const predictionError = predictedScore - score;
  const confidenceError = avgConfidence / 20 - score;
  const near = value => Math.abs(value) < 0.5;
  const predictionClose = near(predictionError);
  const confidenceClose = near(confidenceError);
  const direction = predictionClose && confidenceClose
    ? 'well calibrated'
    : predictionClose
      ? (confidenceError > 0 ? 'overconfident' : 'underconfident')
      : confidenceClose
        ? (predictionError > 0 ? 'overpredicted' : 'underpredicted')
        : Math.sign(predictionError) === Math.sign(confidenceError)
          ? (predictionError > 0 ? 'overpredicted' : 'underpredicted')
          : 'split signal';

  const predictionPhrase = predictionClose
    ? 'Your predicted score was close to the result'
    : predictionError > 0
      ? `You predicted ${predictedScore}/5 against an actual ${score}/5 — overpredicted by ${predictionError}`
      : `You predicted ${predictedScore}/5 against an actual ${score}/5 — underpredicted by ${Math.abs(predictionError)}`;
  const confidencePhrase = confidenceClose
    ? 'average confidence was close to performance'
    : confidenceError > 0
      ? `average confidence was ${Math.round(avgConfidence)}%, which ran ahead of your ${score}/5 score`
      : `average confidence was ${Math.round(avgConfidence)}%, which ran below your ${score}/5 score`;

  let advice;
  if (predictionClose && confidenceClose) {
    advice = 'Both your predicted score and your confidence lined up with performance this time. Try a harder or more mixed set before assuming the topic is secure.';
  } else if (predictionClose) {
    advice = `${predictionPhrase}, but your ${confidencePhrase}. Confidence is not a substitute for a retrieval attempt; score the next set before you decide what to study.`;
  } else if (confidenceClose) {
    advice = `${confidencePhrase.charAt(0).toUpperCase()}${confidencePhrase.slice(1)}, but ${predictionPhrase.toLowerCase()}. Your felt sense of the topic and your score prediction are separate signals; use the observed result to set the next session.`;
  } else if (Math.sign(predictionError) === Math.sign(confidenceError)) {
    const high = predictionError > 0;
    advice = `${predictionPhrase}. ${confidencePhrase.charAt(0).toUpperCase()}${confidencePhrase.slice(1)}. Both signals ran ${high ? 'high' : 'low'}, so the next session should be ${high ? 'a closed-book test with feedback, not more rereading' : 'a harder or more mixed set, because you knew more than you credited'}.`;
  } else {
    advice = `${predictionPhrase}. ${confidencePhrase.charAt(0).toUpperCase()}${confidencePhrase.slice(1)}. The two signals disagree: your score prediction and your felt confidence are pointing in different directions. Use an actual retrieval attempt as the tiebreaker, then adjust one signal at a time.`;
  }

  return { avgConfidence, predictionError, confidenceError, predictionClose, confidenceClose, direction, advice };
}
