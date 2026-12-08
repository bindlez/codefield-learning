export const BRAIN_EVENT = 'codefield:brain-state';
export function brainRecovery(message='') {
  if(/HTTP 40[134]/i.test(message))return {title:'Check the Brain connection',action:'connection',tip:'Choose an available model and check the provider credentials. Your code and question are preserved.'};
  if(/HTTP 429/i.test(message))return {title:'Provider usage limit reached',action:'connection',tip:'Check the provider quota or choose another connected model. You can keep using the editor and built-in examples.'};
  if(/HTTP 50[0234]|high demand/i.test(message))return {title:'The model is busy — retry when ready',action:'retry',tip:'Keep moving: compare expected and actual output, isolate the smallest failing input, and run again after one change.'};
  return {title:'The reply could not finish',action:'retry',tip:'Your code and question are preserved. Retry, or use the current error and examples to test one small change.'};
}

export function publishBrainState(state) {
  if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent(BRAIN_EVENT, {detail:state}));
}

/** A compiler diagnostic is already the next step; do not time an offer over it. */
export function nudgeEligible(state) {
  return Boolean(state && state.kind !== 'start' && !state.compilerFailure);
}

const common = [
  ['unstick', 'Help me move forward', 'Find the most useful next step from the current page, code, and latest result. Name the obstacle plainly, then give ONE concrete action I can take now. If the goal is unclear, ask one focused question. Do not invent a successful run.'],
  ['explain', 'Explain what I’m looking at', 'Explain the selected code or current concept in plain language. Connect it to the current task and distinguish observed results from a reasoned example.'],
  ['plan', 'Make a small plan', 'Help me start this task. Give a short plan with at most three steps, a tiny input/output example, and the first step I should implement. Do not give the complete solution.'],
  ['tests', 'Find the missing edge case', 'Identify the next three useful edge cases for the current code or problem. Give concrete inputs and expected behavior when it is defined. Explain what assumption each case checks.'],
  ['review', 'Review my approach', 'Review the current approach for correctness, clarity, and efficiency. Prioritize the smallest useful improvement. Preserve behavior and failing inputs. If suggesting code, label its scope and explain what to verify.']
];
export function brainActions(mode = 'playground', kind = '') {
  const first = kind === 'error' || kind === 'mismatch'
    ? ['debug','Explain this failure','Use the captured failure and current code to explain the root cause. Identify the relevant line or expected/actual mismatch. Preserve the failing input. Give one minimal next check before suggesting a fix; distinguish an older failure from newer edits.']
    : kind === 'applied'
      ? ['verify','What should I check now?','A reviewed AI change was applied. Suggest concrete checks of the changed behavior, including an edge case. Do not claim execution or success without run evidence.']
      : mode === 'practice'
        ? ['hint','Give me one problem hint','Give one small hint for this problem using my attempt and published examples. Do not give code or reveal the complete solution.']
        : mode === 'lesson'
          ? ['checkpoint','Help with this checkpoint','Use this lesson, checkpoint, and attempt to give one small next step. Explain the concept using a tiny example without giving away the full answer.']
          : common[0];
  return [first, ...common.filter(item=>item[0]!==first[0])].map(([id,label,prompt])=>({id,label,prompt}));
}

export function changeSummary(before, after) {
  const a=String(before).split('\n'), b=String(after).split('\n');
  let start=0, end=0;
  while(start<a.length && start<b.length && a[start]===b[start])start++;
  while(end<a.length-start && end<b.length-start && a[a.length-1-end]===b[b.length-1-end])end++;
  return {removed:a.length-start-end,added:b.length-start-end};
}

export function proposalSource(source, range, suggestion, scope) {
  if (scope === 'document') return String(suggestion);
  if (!range || !Number.isInteger(range.start) || !Number.isInteger(range.end) || range.start<0 || range.end<range.start || range.end>source.length) throw Error('The selection is no longer valid. Review the change again.');
  return source.slice(0,range.start)+String(suggestion)+source.slice(range.end);
}

export function applyReviewedProposal(target, current, source, next) {
  if(target!==current || target.getValue()!==source)throw Error('Your editor changed since this preview. Close and review the suggestion again.');
  if(next===source)return false;
  // The reviewed change is one journaled command, not typing: it must not become
  // a typing checkpoint that the next Ctrl+Z reverses.
  if(typeof target.replaceAll==='function'){target.replaceAll(next);return true;}
  target.selectRange(0,source.length);target.insert(next);return true;
}
