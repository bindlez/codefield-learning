// Authored narration for the lessons that ship a Trace Walkthrough.
// The code and values come from the lesson and its real trace; only the
// plain-language notes are authored here.

export const TRACE_WALKTHROUGHS = {
  'arrays-loops': {
    title: 'Watch the total change',
    intro: 'This is the same loop from the lesson, paused at each real step. Predict the next value of total before you press Next. At any beat you can edit the code and trace your own version.',
    notes: [
      {match: 'let total = 0', text: 'The accumulator starts at zero. Everything the loop adds is measured from this identity.'},
      {match: 'for (let i = 0', text: 'The loop visits one index per pass. The bound is the only thing protecting you from reading past the end.'},
      {match: 'total = total + nums[i]', text: 'Read the right side first: the old total plus the current value. Only then is the new value stored back into total.'},
      {match: 'console.log(total)', text: 'The print happens after the loop has finished. At this point total is the answer for the whole list.'}
    ]
  },
  'hash-maps': {
    title: 'Trade a nested scan for a lookup',
    intro: 'The one-pass version keeps a Map of what it has already seen. Step through it and ask, at each beat, what the partner value is and whether it is already in the Map.',
    notes: [
      {match: 'const seen = new Map()', text: 'An empty Map is the memory of the scan. Keys are values, values are indexes.'},
      {match: 'const partner = target - nums[i]', text: 'The current value needs exactly one partner. Computing it turns a search into a single lookup.'},
      {match: 'if (seen.has(partner))', text: 'This check answers “have I already met the partner?” without scanning the array again.'},
      {match: 'seen.set(nums[i], i)', text: 'The current value is recorded after the check, so a value cannot pair with itself.'}
    ]
  },
  'binary-search': {
    title: 'Halve the range, one bound at a time',
    intro: 'Watch lo, hi, and mid move. Before each Next, decide which half can be discarded. The invariant is that the answer, if it exists, is always inside lo through hi.',
    notes: [
      {match: 'let lo = 0', text: 'The search starts with both bounds inclusive: the whole array is still possible.'},
      {match: 'while (lo <= hi)', text: 'The loop continues while at least one index remains. Equality still needs one check.'},
      {match: 'const mid = lo + Math.floor', text: 'Compute the middle from the current window, not from zero. This form also avoids overflow in other languages.'},
      {match: 'if (nums[mid] < target) lo = mid + 1', text: 'A too-small middle discards itself and everything left of it. One line removes half the remaining range.'},
      {match: 'else hi = mid - 1', text: 'A too-large middle discards itself and everything right of it. The bounds stay inclusive.'},
      {match: 'console.log(found)', text: 'A break leaves the loop with the index; an exhausted range leaves -1.'}
    ]
  }
};

/** The last runnable code example in a lesson is the walkthrough source. */
export function walkthroughCode(lesson) {
  const sections = Array.isArray(lesson?.sections) ? lesson.sections : [];
  const code = sections.filter(section =>
    section?.type === 'code' && section.runnable !== false && String(section.code || '').trim());
  return code.at(-1)?.code || '';
}

export function walkthroughFor(lesson) {
  const config = TRACE_WALKTHROUGHS[lesson?.id];
  if (!config) return null;
  const code = walkthroughCode(lesson);
  if (!code) return null;
  return {...config, code};
}
