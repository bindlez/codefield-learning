// Conversation memory for the Brain.
//
// A learning session usually crosses pages: doodle in the playground, open a
// lesson, then practise. One transcript shared by every page keeps that context
// together, and older turns are folded into a short running summary instead of
// being silently dropped, so the model still knows what the learner was doing
// ten exchanges ago while the prompt stays bounded.

export const CHAT_KEY = 'codefield.ai.chat.v2';
export const SUMMARY_KEY = 'codefield.ai.summary.v1';

// Trim the transcript to the messages a single request will carry: the newest
// turns are kept whole and the ones that no longer fit become short summary
// lines. Callers persist only the returned messages next to the summary, so a
// turn is summarized at most once.
export function compactHistory(messages = [], { keep = 20, carried = {} } = {}) {
  const clean = messages.filter(message => message && message.content && (message.role === 'user' || message.role === 'assistant'));
  if (clean.length <= keep) return { messages: clean, summarized: [], summary: carried };
  const summarized = clean.slice(0, clean.length - keep);
  const summary = summarized.reduce((current, message) => mergeSummary(current, message), carried);
  return { messages: clean.slice(-keep), summarized, summary };
}

// Summaries stay small: cite the text, keep the most recent topics and cap the
// list. `through` is informational, for callers that inspect the summary.
export function mergeSummary(carried = {}, message = {}, cap = 6) {
  const previous = Array.isArray(carried.topics) ? carried.topics : [];
  const text = String(message.content || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  if (!text) return carried;
  const label = message.role === 'assistant' ? `answered: ${text}` : `asked: ${text}`;
  const same = previous.indexOf(label);
  if (same !== -1) return {...carried, topics: [...previous.slice(0, same), ...previous.slice(same + 1), label], t: Date.now()};
  const through = Number.isInteger(carried.through) ? carried.through + 1 : 0;
  return {topics: [...previous, label].slice(-cap), through, t: Date.now()};
}

export function summaryText(summary = {}) {
  const topics = Array.isArray(summary.topics) ? summary.topics.filter(Boolean) : [];
  if (!topics.length) return '';
  return 'Earlier in this session:\n' + topics.map(topic => '- ' + topic).join('\n');
}
