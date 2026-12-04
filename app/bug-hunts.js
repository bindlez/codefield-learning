// Shipped Bug Hunt packs.
//
// Each pack runs entirely in the local workers (JavaScript, Python, Ruby).
// The broken code is deliberately plausible: it is the kind of bug a learner
// writes while translating a correct idea into a loop.

export const BUG_HUNTS = [
  {
    id: 'js-off-by-one-sum',
    title: 'The loop that reads past the end',
    language: 'javascript',
    level: 'beginner',
    minutes: 8,
    brief: 'The program should add every number in the list. It prints NaN for a normal list and fails the single-value case too.',
    functionName: 'sumAll',
    starter: `function sumAll(numbers) {
  let total = 0;
  for (let i = 0; i <= numbers.length; i++) {
    total = total + numbers[i];
  }
  return total;
}`,
    tests: [
      {name: 'three values', args: [[1, 2, 3]], expected: 6},
      {name: 'one value', args: [[5]], expected: 5},
      {name: 'empty list', args: [[]], expected: 0}
    ],
    hints: [
      'Write down the valid indexes for [1, 2, 3]. Does the loop visit any index outside that list?',
      'What is numbers[numbers.length]? Add a console.log for i and numbers[i] if you need to see it.',
      'The condition should stop before the length, not at it.'
    ],
    diagnosis: 'The loop uses <=, so the final pass reads numbers[numbers.length], which is one past the end and evaluates to undefined. Adding undefined turns the total into NaN. Use < so the loop visits 0 through length - 1.',
    diagnosisTerms: ['off by one', 'past the end', 'length', 'bound', 'undefined', 'less than'],
    fixed: `function sumAll(numbers) {
  let total = 0;
  for (let i = 0; i < numbers.length; i++) {
    total = total + numbers[i];
  }
  return total;
}`
  },
  {
    id: 'js-lexicographic-largest',
    title: 'The largest number that sorts like a string',
    language: 'javascript',
    level: 'beginner',
    minutes: 8,
    brief: 'This should return the largest number. It returns 9 from [10, 9], and it returns strings instead of numbers.',
    functionName: 'largest',
    starter: `function largest(numbers) {
  return numbers.sort().at(-1);
}`,
    tests: [
      {name: 'two-digit versus one-digit', args: [[10, 9]], expected: 10},
      {name: 'mixed magnitudes', args: [[2, 100, 25]], expected: 100},
      {name: 'negatives', args: [[-5, -2]], expected: -2}
    ],
    hints: [
      'Run [10, 9].sort() in the editor. What are the values and their types now?',
      'Default sort converts items to strings and compares character by character, so "9" beats "10".',
      'Pass a comparator: (a, b) => a - b.'
    ],
    diagnosis: 'Array sort converts values to strings by default, so [10, 9] is compared as "10" and "9" and "9" wins. at(-1) then returns that string. Pass a numeric comparator, (a, b) => a - b, so the values are ordered as numbers and stay numbers.',
    diagnosisTerms: ['lexicographic', 'string', 'comparator', 'a b', 'numeric', 'sort'],
    fixed: `function largest(numbers) {
  return numbers.sort((a, b) => a - b).at(-1);
}`
  },
  {
    id: 'js-missing-return',
    title: 'The answer that falls off the end',
    language: 'javascript',
    level: 'beginner',
    minutes: 6,
    brief: 'The duplicate check is right for lists that contain a duplicate, but unique lists return undefined.',
    functionName: 'hasDuplicate',
    starter: `function hasDuplicate(numbers) {
  const seen = new Set();
  for (const number of numbers) {
    if (seen.has(number)) {
      return true;
    }
    seen.add(number);
  }
}`,
    tests: [
      {name: 'all unique', args: [[1, 2, 3]], expected: false},
      {name: 'one repeat', args: [[1, 2, 1]], expected: true},
      {name: 'empty', args: [[]], expected: false}
    ],
    hints: [
      'What does the function return when the loop finishes without finding a duplicate?',
      'There is no explicit return after the loop, so JavaScript returns undefined.',
      'Add return false after the loop. It is the answer for every unique list.'
    ],
    diagnosis: 'The function only returns inside the loop. When every value is unique the loop ends and execution falls off the function, so JavaScript returns undefined. Add return false after the loop as the complete answer for the no-duplicate case.',
    diagnosisTerms: ['return false', 'undefined', 'after the loop', 'falls off', 'missing return'],
    fixed: `function hasDuplicate(numbers) {
  const seen = new Set();
  for (const number of numbers) {
    if (seen.has(number)) {
      return true;
    }
    seen.add(number);
  }
  return false;
}`
  },
  {
    id: 'py-stale-window',
    title: 'The window that never forgets',
    language: 'python',
    level: 'intermediate',
    minutes: 10,
    brief: 'The function should return the length of the longest substring without repeating characters. Repeated text makes the window shrink to one character.',
    functionName: 'longest_unique',
    starter: `def longest_unique(text):
    seen = set()
    left = 0
    best = 0
    for right, char in enumerate(text):
        while char in seen and left < right:
            left += 1
        seen.add(char)
        best = max(best, right - left + 1)
    return best`,
    tests: [
      {name: 'a longer run after a repeat', args: ['abcadefgh'], expected: 8},
      {name: 'pwwkew', args: ['pwwkew'], expected: 3},
      {name: 'all repeated', args: ['bbbbb'], expected: 1},
      {name: 'empty', args: [''], expected: 0}
    ],
    hints: [
      'Print text[left] just before left += 1. What happens to that character in seen?',
      'Moving left does not remove anything from the set. The set still contains the character that triggered the shrink.',
      'Remove text[left] from seen before you advance left.'
    ],
    diagnosis: 'The window moves left forward but never removes text[left] from seen. The set keeps stale characters, so every later check thinks the window still contains them. Remove text[left] from seen before incrementing left; then the set describes only the current window.',
    diagnosisTerms: ['remove', 'seen', 'left', 'stale', 'window', 'set'],
    fixed: `def longest_unique(text):
    seen = set()
    left = 0
    best = 0
    for right, char in enumerate(text):
        while char in seen:
            seen.remove(text[left])
            left += 1
        seen.add(char)
        best = max(best, right - left + 1)
    return best`
  },
  {
    id: 'rb-each-returns-receiver',
    title: 'The block that changed a copy',
    language: 'ruby',
    level: 'beginner',
    minutes: 8,
    brief: 'The method should return a new array with every even number doubled. It returns the original array unchanged.',
    functionName: 'double_evens',
    starter: `def double_evens(numbers)
  numbers.each do |number|
    number = number * 2 if number.even?
  end
end`,
    tests: [
      {name: 'mixed values', args: [[1, 2, 3, 4]], expected: [1, 4, 3, 8]},
      {name: 'empty', args: [[]], expected: []},
      {name: 'all even', args: [[2, 2]], expected: [4, 4]}
    ],
    hints: [
      'Open irb in your head: what does [1, 2].each { |n| n = n * 2 } return?',
      'each returns its receiver. Assigning to the block variable changes a local copy, not the array.',
      'Use map. The last expression in the block becomes the replacement value.'
    ],
    diagnosis: 'each returns the original array, and assigning to the block variable only changes a local copy of that element. Use map and return its new array; the block value becomes the replacement for each item.',
    diagnosisTerms: ['map', 'each', 'return', 'copy', 'new array', 'receiver'],
    fixed: `def double_evens(numbers)
  numbers.map do |number|
    number.even? ? number * 2 : number
  end
end`
  }
];

export function findBugHunt(id) {
  return BUG_HUNTS.find(pack => pack.id === id) || BUG_HUNTS[0] || null;
}
