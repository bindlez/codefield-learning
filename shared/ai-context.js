// Bounded, consistent context across Playground, lessons and problem solving.
// This module is intentionally pure so the browser coach and the server's
// ambient layer format evidence in exactly the same way.
export function shareableCoachContext(current = {}, includeCode = true) {
  if (includeCode) return current;
  const { code, selection, output, lastRun, ...rest } = current;
  return rest;
}

export function formatCoachContext(current = {}, includeCode = true) {
  const stringify = value => {
    if (typeof value === 'string') return value;
    try { return JSON.stringify(value, null, 2) || ''; } catch { return ''; }
  };
  const lines = [`Mode: ${current.mode || 'playground'}`];
  for (const [key, label] of [['title','Title'],['language','Language']]) if (current[key]) lines.push(`${label}: ${String(current[key]).slice(0, 300)}`);
  if (current.details) lines.push(stringify(current.details).slice(0, 3500));
  if (current.challenge) lines.push('Current challenge: ' + stringify(current.challenge).slice(0, 1500));
  if (includeCode) {
    if (current.code) lines.push('Current code:\n' + String(current.code).slice(0, 16000));
    if (current.selection) lines.push('Selected code (focus on this):\n' + String(current.selection).slice(0, 6000));
    const result = current.output ?? current.lastRun?.result ?? current.lastRun;
    if (result) lines.push('Latest output or test result:\n' + stringify(result).slice(0, 6000));
  }
  return lines.join('\n');
}
