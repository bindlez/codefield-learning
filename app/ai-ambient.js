// Thin client for the server's ambient AI layer. The server owns provider
// selection, prompts, limits, and caching; the workspace only sends the
// evidence needed for one task and renders the answer where it already works.

import { AMBIENT_LIMITS } from '../shared/ai-limits.js';

const endpoint = '/api/ai/assist';

function errorFrom(data, status) {
  return new Error(data?.error || `Server AI returned HTTP ${status}.`);
}

export async function ambientStatus({ signal, refresh = false } = {}) {
  const response = await fetch('/api/ai/status' + (refresh ? '?refresh=1' : ''), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw errorFrom(data, response.status);
  return data;
}

/** One bounded request. Task names are fixed by the server, not free-form. */
export async function ambientAssist(task, { question = '', context = null, history = [], level = 'guided', includeCode = true, signal } = {}) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    cache: 'no-store',
    body: JSON.stringify({ task, question, context, history, level, includeCode }),
    signal
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw errorFrom(data, response.status);
  if (!data.text?.trim()) throw new Error('Server AI returned no text.');
  return data;
}

const taskByLabel = [
  [/hint/i, 'hint'],
  [/review/i, 'review'],
  [/why is it failing|failure|error|debug|diagnos|find a bug/i, 'diagnose'],
  [/explain/i, 'explain'],
  [/edge case/i, 'review'],
  [/quiz/i, 'quiz'],
  [/recap|summar/i, 'recap'],
  [/brief|overview|what.*practice/i, 'brief']
];

export function ambientTaskForLabel(label = '') {
  return taskByLabel.find(([pattern]) => pattern.test(String(label)))?.[1] || 'chat';
}

/**
 * Adapt the coach's message array to the ambient contract. The system prompt
 * already contains the bounded workspace context; it is passed as evidence,
 * not concatenated into the user's question.
 */
export async function ambientChat(options = {}) {
  const messages = Array.isArray(options.messages) ? options.messages : [];
  const users = messages.filter(message => message?.role === 'user' && String(message.content || '').trim());
  const question = String(users.at(-1)?.content || '').trim();
  const context = options.ambientContext != null
    ? options.ambientContext
    : messages
      .filter(message => message?.role === 'system')
      .map(message => String(message.content || ''))
      .join('\n\n')
      .slice(0, AMBIENT_LIMITS.contextChars);
  const includeCode = options.includeCode !== false;
  const history = includeCode
    ? messages
      .filter(message => ['user', 'assistant'].includes(message?.role))
      .slice(-(AMBIENT_LIMITS.historyMessages + 1), -1)
      .map(message => ({ role: message.role, content: String(message.content || '') }))
      .filter(message => message.content.trim())
    : [];
  const result = await ambientAssist(options.ambientTask || ambientTaskForLabel(options.label), {
    question,
    context,
    history,
    level: options.level,
    includeCode,
    signal: options.signal
  });
  return result.text;
}
